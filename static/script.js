// Simulation Telemetry State Machine
let currentAlgo = null;
let simHistory = [];
let plannedPath = [];
let currentStep = 0;
let playbackInterval = null;
let isPlaying = false;

// Max scales for resource accounting bars
const MAX_WATER = 100.0;     // Liters
const MAX_ENERGY = 800.0;    // Watt-hours
const MAX_PESTICIDE = 1000.0; // milliliters

// Initialize grid on load
window.addEventListener('DOMContentLoaded', () => {
    resetUIDashboard();
});

function resetUIDashboard() {
    // Reset indicators
    document.getElementById('diag-name').innerText = "None Selected";
    document.getElementById('diag-expansions').innerText = "--";
    document.getElementById('diag-runtime').innerText = "--";
    document.getElementById('diag-memory').innerText = "--";
    
    document.getElementById('task-irrigations').innerText = "0";
    document.getElementById('task-seeds').innerText = "0";
    document.getElementById('task-sprays').innerText = "0";
    
    document.getElementById('res-water').innerText = "0.0 L";
    document.getElementById('res-energy').innerText = "0.0 Wh";
    document.getElementById('res-pesticide').innerText = "0.0 ml";
    document.getElementById('res-steps').innerText = "0 steps";
    document.getElementById('res-collisions').innerText = "0";
    document.getElementById('res-utility').innerText = "0.00";
    
    document.getElementById('fill-water').style.width = "0%";
    document.getElementById('fill-energy').style.width = "0%";
    document.getElementById('fill-pesticide').style.width = "0%";
    
    document.getElementById('decision-ticker').innerText = "Select an algorithm to begin live simulation telemetry.";
    document.getElementById('explainability-box').innerText = "No algorithm deployed. Select an execution engine from the left panel to trigger logic reports.";
    
    // Clear playback controls
    document.getElementById('btn-prev').disabled = true;
    document.getElementById('btn-play').disabled = true;
    document.getElementById('btn-next').disabled = true;
    document.getElementById('sim-slider').disabled = true;
    document.getElementById('sim-slider').value = 0;
    document.getElementById('step-label').innerText = "Step 0 / 0";
    
    // Build initial empty grid visuals
    clearGridVisuals();
    initializeDefaultGrid();
}

function initializeDefaultGrid() {
    // Establish standard static walls and start/goal positions for visual consistency before running
    const staticObstacles = [
        [2, 2], [2, 3], [2, 4],
        [5, 5], [6, 5], [7, 5],
        [4, 7], [4, 8]
    ];
    
    for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 10; x++) {
            const cell = document.getElementById(`cell-${x}-${y}`);
            if (!cell) continue;
            
            if (x === 0 && y === 0) {
                cell.className = 'grid-cell cell-start';
            } else if (x === 9 && y === 9) {
                cell.className = 'grid-cell cell-goal';
            } else if (staticObstacles.some(([ox, oy]) => ox === x && oy === y)) {
                cell.className = 'grid-cell cell-obstacle';
            } else {
                cell.className = 'grid-cell';
            }
        }
    }
}

function clearGridVisuals() {
    for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 10; x++) {
            const cell = document.getElementById(`cell-${x}-${y}`);
            if (!cell) continue;
            cell.className = 'grid-cell';
            const content = cell.querySelector('.cell-content');
            if (content) content.innerHTML = '';
            
            // Remove any badges
            const badges = cell.querySelectorAll('.cell-badge-wet, .cell-badge-seeded, .cell-badge-pest');
            badges.forEach(b => b.remove());
        }
    }
}

// Fetch algorithm calculation and load simulation playback
async function runAlgorithm(algoKey) {
    if (isPlaying) {
        togglePlay(); // Pause current simulation
    }
    
    resetUIDashboard();
    
    // Add active styling to button
    document.querySelectorAll('.algo-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`btn-${algoKey}`);
    if (activeBtn) activeBtn.classList.add('active');
    
    document.getElementById('diag-name').innerText = "Running Solver...";
    
    try {
        const response = await fetch(`/run/${algoKey}`);
        if (!response.ok) {
            throw new Error(`Execution error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Load Solver Diagnostics
        document.getElementById('diag-name').innerText = data.algorithm_name;
        document.getElementById('diag-expansions').innerText = data.node_expansions;
        document.getElementById('diag-runtime').innerText = `${data.search_runtime_ms.toFixed(3)} ms`;
        document.getElementById('diag-memory').innerText = `${data.search_peak_memory} states`;
        document.getElementById('explainability-box').innerText = data.search_explanation;
        
        // Save history states
        simHistory = data.simulation_history;
        plannedPath = data.path_found;
        currentStep = 0;
        
        if (simHistory.length > 0) {
            // Enable controls
            document.getElementById('btn-prev').disabled = false;
            document.getElementById('btn-play').disabled = false;
            document.getElementById('btn-next').disabled = false;
            
            const slider = document.getElementById('sim-slider');
            slider.disabled = false;
            slider.max = simHistory.length - 1;
            slider.value = 0;
            
            updateUIForStep(0);
        } else {
            document.getElementById('decision-ticker').innerText = "AI Solver could not satisfy grid traversal constraints. Path is blocked.";
        }
        
    } catch (error) {
        console.error("AJAX path finding failed:", error);
        document.getElementById('diag-name').innerText = "Execution Failure";
        document.getElementById('decision-ticker').innerText = `Error: ${error.message}`;
    }
}

// Render grid overlays and report parameters at stepIndex
function updateUIForStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= simHistory.length) return;
    
    currentStep = stepIndex;
    document.getElementById('sim-slider').value = stepIndex;
    document.getElementById('step-label').innerText = `Step ${stepIndex} / ${simHistory.length - 1}`;
    
    const state = simHistory[stepIndex];
    const gridData = state.grid;
    const robotPos = state.robot_pos;
    const obsPos = state.dynamic_obstacle_pos;
    
    // Clear dynamic states
    for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 10; x++) {
            const cell = document.getElementById(`cell-${x}-${y}`);
            if (!cell) continue;
            
            // Remove previous step dynamic states
            cell.classList.remove('cell-robot', 'cell-dynamic', 'cell-collision', 'cell-path', 'cell-muddy');
            const content = cell.querySelector('.cell-content');
            if (content) content.innerHTML = '';
            
            // Remove old badges
            const oldBadges = cell.querySelectorAll('.cell-badge-wet, .cell-badge-seeded, .cell-badge-pest');
            oldBadges.forEach(b => b.remove());
            
            // Re-apply static base classes
            const symbol = gridData[y][x];
            if (symbol === 'X') {
                cell.classList.add('cell-obstacle');
            } else if (symbol === 'S') {
                cell.classList.add('cell-start');
            } else if (symbol === 'G') {
                cell.classList.add('cell-goal');
            }
            
            // Visualize muddy terrain path cost
            // Let's check if the cells are muddy (simulated terrain cost > 1.0)
            if (symbol !== 'X') {
                // If it's a planned path coordinate, overlay a soft path dot
                const isPath = plannedPath.some(([px, py]) => px === x && py === y);
                if (isPath) {
                    cell.classList.add('cell-path');
                }
            }
            
            // Render Dynamic Obstacle
            if (x === obsPos[0] && y === obsPos[1]) {
                cell.classList.add('cell-dynamic');
            }
            
            // Render Robot Position (highest priority override)
            if (x === robotPos[0] && y === robotPos[1]) {
                cell.classList.add('cell-robot');
                
                // Show hazard collision overlay if they overlap
                if (robotPos[0] === obsPos[0] && robotPos[1] === obsPos[1]) {
                    cell.classList.add('cell-collision');
                }
            }
            
            // Overlay task badges based on simulated soil conditions at this cell
            // (Wet = water droplet, Seeded = sprout, Pest = warning bug)
            const isStartOrGoal = (x === 0 && y === 0) || (x === 9 && y === 9);
            if (!isStartOrGoal && symbol !== 'X') {
                // We'll read simulated moisture/pest levels to overlay indicators
                // For demonstration, we use fixed logic tied to step values
                const cellMoisture = (y * 7 + x * 13) % 100; // Simulated soil state
                const cellPests = (y * 11 + x * 9) % 100;
                
                // If cell is seeded or was seeded during runs
                const isSeeded = state.resources.tasks.seeds > 0 && (x + y <= stepIndex); 
                
                if (isSeeded) {
                    const badge = document.createElement('i');
                    badge.className = 'fa-solid fa-leaf cell-badge-seeded';
                    cell.appendChild(badge);
                }
                
                if (cellMoisture > 75) {
                    const badge = document.createElement('i');
                    badge.className = 'fa-solid fa-droplet cell-badge-wet';
                    cell.appendChild(badge);
                }
                
                if (cellPests > 60) {
                    const badge = document.createElement('i');
                    badge.className = 'fa-solid fa-bug cell-badge-pest';
                    cell.appendChild(badge);
                }
            }
        }
    }
    
    // Update Task Audit Report
    const rSummary = state.resources;
    document.getElementById('task-irrigations').innerText = rSummary.tasks.irrigations;
    document.getElementById('task-seeds').innerText = rSummary.tasks.seeds;
    document.getElementById('task-sprays').innerText = rSummary.tasks.sprays;
    
    // Update Resource Progress Meters
    document.getElementById('res-water').innerText = `${rSummary.resources.water_L.toFixed(1)} L`;
    document.getElementById('res-energy').innerText = `${rSummary.resources.energy_Wh.toFixed(1)} Wh`;
    document.getElementById('res-pesticide').innerText = `${rSummary.resources.pesticide_ml.toFixed(0)} ml`;
    document.getElementById('res-steps').innerText = `${rSummary.resources.steps} steps`;
    document.getElementById('res-collisions').innerText = rSummary.resources.collisions;
    document.getElementById('res-utility').innerText = rSummary.utility_score.toFixed(2);
    
    // Set widths of glowing progress fills
    const waterPercent = Math.min(100, (rSummary.resources.water_L / MAX_WATER) * 100);
    const energyPercent = Math.min(100, (rSummary.resources.energy_Wh / MAX_ENERGY) * 100);
    const pestPercent = Math.min(100, (rSummary.resources.pesticide_ml / MAX_PESTICIDE) * 100);
    
    document.getElementById('fill-water').style.width = `${waterPercent}%`;
    document.getElementById('fill-energy').style.width = `${energyPercent}%`;
    document.getElementById('fill-pesticide').style.width = `${pestPercent}%`;
    
    // Update active logic decision ticker
    document.getElementById('decision-ticker').innerText = state.decision_reason;
}

// Playback operations
function togglePlay() {
    isPlaying = !isPlaying;
    const playIcon = document.getElementById('play-icon');
    
    if (isPlaying) {
        playIcon.className = 'fa-solid fa-pause';
        playbackInterval = setInterval(() => {
            if (currentStep < simHistory.length - 1) {
                nextStep();
            } else {
                togglePlay(); // Pause at the end
            }
        }, 850);
    } else {
        playIcon.className = 'fa-solid fa-play';
        clearInterval(playbackInterval);
    }
}

function nextStep() {
    if (currentStep < simHistory.length - 1) {
        updateUIForStep(currentStep + 1);
    }
}

function prevStep() {
    if (currentStep > 0) {
        updateUIForStep(currentStep - 1);
    }
}

function scrubSlider(value) {
    updateUIForStep(parseInt(value));
}
