import React, { useState, useEffect, useRef } from 'react'
import {
  Sprout,
  Droplet,
  Bug,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Cpu,
  Activity,
  RotateCcw,
  Compass,
  ListTodo,
  Zap,
  Quote,
  Flame,
  HelpCircle,
  Sword,
  Sliders,
  BarChart4,
  LayoutDashboard,
  Eraser,
  Grid3X3,
  Award,
  Crown
} from 'lucide-react'
import confetti from 'canvas-confetti'

// Maximum scales for resource meters
const MAX_WATER = 100.0     // Liters
const MAX_ENERGY = 800.0    // Watt-hours
const MAX_PESTICIDE = 1000.0 // Milliliters

export default function App() {
  // Navigation Routing State
  const [activeTab, setActiveTab] = useState('dashboard') // dashboard | arena | studio | analytics

  // Sandbox Brush Editor State
  const [activeBrush, setActiveBrush] = useState(null) // moisture | seed | pest | obstacle | clear

  // Solver & Dashboard States
  const [selectedAlgo, setSelectedAlgo] = useState(null)
  const [solverStatus, setSolverStatus] = useState('online') // online, computing, playing, blocked
  const [diagnostics, setDiagnostics] = useState({
    name: 'None Selected',
    expansions: '--',
    runtime: '--',
    memory: '--',
    explanation: 'No algorithm deployed. Select an execution engine from the left panel to trigger logic reports and constraint satisfaction checks.'
  })

  // Playback Player States
  const [simHistory, setSimHistory] = useState([])
  const [plannedPath, setPlannedPath] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(600) // ms per step

  // Synchronized Grid Environment State
  const [envState, setEnvState] = useState({
    grid: Array(10).fill().map(() => Array(10).fill('0')),
    soil_moisture: Array(10).fill().map(() => Array(10).fill(50)),
    pest_detected: Array(10).fill().map(() => Array(10).fill(0)),
    seeded: Array(10).fill().map(() => Array(10).fill(false)),
    terrain_cost: Array(10).fill().map(() => Array(10).fill(1.0)),
    robot_pos: [0, 0],
    dynamic_obstacle_pos: [3, 6],
    static_obstacles: [
      [2, 2], [2, 3], [2, 4],
      [5, 5], [6, 5], [7, 5],
      [4, 7], [4, 8]
    ]
  })

  // Algorithm Battle Arena States
  const [arenaAlgoA, setArenaAlgoA] = useState('bfs')
  const [arenaAlgoB, setArenaAlgoB] = useState('a_star')
  const [arenaResultA, setArenaResultA] = useState(null)
  const [arenaResultB, setArenaResultB] = useState(null)
  const [arenaRunning, setArenaRunning] = useState(false)

  // Rule & Logic Studio Simulator States
  const [simMoisture, setSimMoisture] = useState(25)
  const [simPests, setSimPests] = useState(15)
  const [simSeeded, setSimSeeded] = useState(false)
  const [simDirection, setSimDirection] = useState('E')
  const [simRobotAheadBlocked, setSimRobotAheadBlocked] = useState(false)

  const playbackTimer = useRef(null)

  // Fetch initial environment configuration on mount
  useEffect(() => {
    fetchEnvState('/api/state')
  }, [])

  // Manage playback timer
  useEffect(() => {
    if (isPlaying) {
      playbackTimer.current = setInterval(() => {
        if (currentStep < simHistory.length - 1) {
          setCurrentStep(prev => prev + 1)
        } else {
          setIsPlaying(false) // Stop at the end
          triggerSuccessConfetti()
        }
      }, playbackSpeed)
    } else {
      clearInterval(playbackTimer.current)
    }

    return () => clearInterval(playbackTimer.current)
  }, [isPlaying, currentStep, simHistory, playbackSpeed])

  // Fetch API handler
  const fetchEnvState = async (url) => {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP error: ${response.status}`)
      const data = await response.json()
      
      // Ensure static obstacles are tracked locally
      const defaultObstacles = [
        [2, 2], [2, 3], [2, 4],
        [5, 5], [6, 5], [7, 5],
        [4, 7], [4, 8]
      ]
      setEnvState({
        ...data,
        static_obstacles: data.static_obstacles ? data.static_obstacles.map(p => Array.isArray(p) ? p : [p[0], p[1]]) : defaultObstacles
      })
    } catch (err) {
      console.error('Failed to load environment state:', err)
    }
  }

  // Trigger celebration on successful run completion
  const triggerSuccessConfetti = () => {
    const duration = 2 * 1000
    const end = Date.now() + duration

    ;(function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#06b6d4', '#10b981', '#f59e0b']
      })
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#06b6d4', '#10b981', '#f59e0b']
      })

      if (Date.now() < end) {
        requestAnimationFrame(frame)
      }
    })()
  }

  // Reset the entire environment layout and clear stats
  const handleResetEnvironment = async () => {
    setIsPlaying(false)
    setSelectedAlgo(null)
    setSimHistory([])
    setPlannedPath([])
    setCurrentStep(0)
    setSolverStatus('online')
    setArenaResultA(null)
    setArenaResultB(null)
    setDiagnostics({
      name: 'None Selected',
      expansions: '--',
      runtime: '--',
      memory: '--',
      explanation: 'Environment regenerated. Select an execution engine from the left panel to trigger logic reports and constraint satisfaction checks.'
    })
    await fetchEnvState('/api/reset')
  }

  // Run selected pathfinder algorithm
  const handleRunAlgorithm = async (algoKey) => {
    if (isPlaying) setIsPlaying(false)
    setSelectedAlgo(algoKey)
    setSolverStatus('computing')
    setDiagnostics(prev => ({ ...prev, name: 'Computing Route...' }))

    try {
      const response = await fetch(`/run/${algoKey}`)
      if (!response.ok) throw new Error(`Server error: ${response.status}`)
      const data = await response.json()

      setDiagnostics({
        name: data.algorithm_name,
        expansions: data.node_expansions,
        runtime: `${data.search_runtime_ms.toFixed(3)} ms`,
        memory: `${data.search_peak_memory} states`,
        explanation: data.search_explanation
      })

      setSimHistory(data.simulation_history)
      setPlannedPath(data.path_found)
      setCurrentStep(0)

      if (data.simulation_history.length > 0) {
        setSolverStatus('playing')
        setIsPlaying(true)
      } else {
        setSolverStatus('blocked')
      }
    } catch (err) {
      console.error('Algorithm solver run failed:', err)
      setSolverStatus('online')
      setDiagnostics({
        name: 'Solver Failure',
        expansions: '--',
        runtime: '--',
        memory: '--',
        explanation: `Solver execution encountered an error: ${err.message}. Please reset environment and try again.`
      })
    }
  }

  // Run side-by-side Battle Arena Comparison
  const handleRunBattle = async () => {
    setArenaRunning(true)
    setArenaResultA(null)
    setArenaResultB(null)

    try {
      // Fetch Solver A
      const respA = await fetch(`/run/${arenaAlgoA}`)
      if (!respA.ok) throw new Error(`Solver A execution failed: ${respA.status}`)
      const dataA = await respA.json()
      setArenaResultA(dataA)

      // Fetch Solver B
      const respB = await fetch(`/run/${arenaAlgoB}`)
      if (!respB.ok) throw new Error(`Solver B execution failed: ${respB.status}`)
      const dataB = await respB.json()
      setArenaResultB(dataB)

      // Trigger high-grade battle celebration confetti!
      triggerSuccessConfetti()
    } catch (err) {
      console.error('Battle execution error:', err)
    } finally {
      setArenaRunning(false)
    }
  }

  // Handle manual painting/custom soil grid sandbox edits
  const handleCellClick = (x, y) => {
    if (!activeBrush) return
    if ((x === 0 && y === 0) || (x === 9 && y === 9)) return // Start and Goal are locked

    const gridCopy = displayGrid.map(row => [...row])
    const moistureCopy = moistureGrid.map(row => [...row])
    const pestCopy = pestGrid.map(row => [...row])
    const seededCopy = seededGrid.map(row => [...row])
    const costCopy = costGrid.map(row => [...row])
    let obstaclesCopy = [...envState.static_obstacles]

    if (activeBrush === 'moisture') {
      moistureCopy[y][x] = 85
    } else if (activeBrush === 'seed') {
      seededCopy[y][x] = true
    } else if (activeBrush === 'pest') {
      pestCopy[y][x] = 80
    } else if (activeBrush === 'obstacle') {
      const isAlreadyObstacle = obstaclesCopy.some(([ox, oy]) => ox === x && oy === y)
      if (isAlreadyObstacle) {
        obstaclesCopy = obstaclesCopy.filter(([ox, oy]) => !(ox === x && oy === y))
        gridCopy[y][x] = '0'
        costCopy[y][x] = 1.0
      } else {
        obstaclesCopy.push([x, y])
        gridCopy[y][x] = 'X'
        costCopy[y][x] = 999.0
      }
    } else if (activeBrush === 'clear') {
      moistureCopy[y][x] = 50
      pestCopy[y][x] = 0
      seededCopy[y][x] = false
      costCopy[y][x] = 1.0
      gridCopy[y][x] = '0'
      obstaclesCopy = obstaclesCopy.filter(([ox, oy]) => !(ox === x && oy === y))
    }

    setEnvState({
      ...envState,
      grid: gridCopy,
      soil_moisture: moistureCopy,
      pest_detected: pestCopy,
      seeded: seededCopy,
      terrain_cost: costCopy,
      static_obstacles: obstaclesCopy
    })
  }

  // Current active frame data
  const currentFrame = simHistory.length > 0 ? simHistory[currentStep] : null
  
  // Grid layouts to display
  const displayGrid = currentFrame ? currentFrame.grid : envState.grid
  const robotPos = currentFrame ? currentFrame.robot_pos : envState.robot_pos
  const obstaclePos = currentFrame ? currentFrame.dynamic_obstacle_pos : envState.dynamic_obstacle_pos
  
  const moistureGrid = currentFrame ? currentFrame.soil_moisture : envState.soil_moisture
  const pestGrid = currentFrame ? currentFrame.pest_detected : envState.pest_detected
  const seededGrid = currentFrame ? currentFrame.seeded : envState.seeded
  const costGrid = currentFrame ? currentFrame.terrain_cost : envState.terrain_cost

  // Resources stats summary
  const stats = currentFrame ? currentFrame.resources : {
    tasks: { irrigations: 0, sprays: 0, seeds: 0 },
    resources: { water_L: 0, energy_Wh: 0, pesticide_ml: 0, steps: 0, collisions: 0 },
    utility_score: 0.00
  }

  const algos = [
    { key: 'bfs', label: 'BFS (Simple Coverage)', icon: <Activity className="w-4 h-4 text-cyan-400" /> },
    { key: 'dfs', label: 'DFS (Deep Exploration)', icon: <ListTodo className="w-4 h-4 text-pink-400" /> },
    { key: 'ucs', label: 'UCS (Cost-Based Path)', icon: <Compass className="w-4 h-4 text-cyan-400" /> },
    { key: 'a_star', label: 'A* Search (Heuristics)', icon: <Zap className="w-4 h-4 text-emerald-400" /> },
    { key: 'ida_star', label: 'IDA* (Memory-Bounded)', icon: <Cpu className="w-4 h-4 text-indigo-400" /> },
    { key: 'csp', label: 'CSP Backtracking', icon: <Compass className="w-4 h-4 text-amber-400" /> },
    { key: 'local_search', label: 'Local Search (Conflicts)', icon: <Activity className="w-4 h-4 text-yellow-400" /> },
    { key: 'sat', label: 'SAT-Based Reasoning', icon: <Cpu className="w-4 h-4 text-teal-400" /> },
    { key: 'minimax', label: 'Minimax + Alpha-Beta', icon: <Flame className="w-4 h-4 text-red-400" /> },
    { key: 'expectimax', label: 'Expectimax (Uncertainty)', icon: <Compass className="w-4 h-4 text-orange-400" /> },
    { key: 'policy', label: 'Policy Selection', icon: <Sprout className="w-4 h-4 text-green-400" /> },
    { key: 'bayes', label: 'Bayesian Inference', icon: <HelpCircle className="w-4 h-4 text-purple-400" /> },
    { key: 'expectiminimax', label: 'Expectiminimax', icon: <Flame className="w-4 h-4 text-rose-500" /> }
  ]

  // Knowledge Graph Entity relations mapping
  const kgEntities = [
    {
      name: 'Robot 🚜',
      relations: [
        { label: 'has_role', target: 'Autonomous Planner' },
        { label: 'seeks', target: 'Goal Cell' }
      ]
    },
    {
      name: 'Static Obstacle ✖',
      relations: [
        { label: 'is_a', target: 'Impassable Hazard' },
        { label: 'triggers', target: 'Evasion Protocol' }
      ]
    },
    {
      name: 'Dynamic Obstacle 🤖',
      relations: [
        { label: 'is_a', target: 'Moving Hazard' },
        { label: 'triggers', target: 'Evasion Protocol' }
      ]
    },
    {
      name: 'Goal G',
      relations: [
        { label: 'represents', target: 'Target Destination' },
        { label: 'requires', target: 'Farming Task Completion' }
      ]
    }
  ]

  // Evaluate interactive rules logic output in real-time
  const getEvaluatedRuleResult = () => {
    if (simRobotAheadBlocked) {
      return {
        rule: 'IF obstacle ahead -> Turn Right',
        action: 'Turn Right (Clockwise Direction)',
        explanation: 'Farming rules require collision avoidance. Robot turns to prevent damage.',
        activeId: 'rule-obstacle'
      }
    }
    if (simMoisture < 30) {
      return {
        rule: 'IF moisture < 30% -> Irrigate',
        action: 'Activate Irrigation pump (Waterspent)',
        explanation: `Simulated cell moisture (${simMoisture}%) triggers hydration system threshold.`,
        activeId: 'rule-water'
      }
    }
    if (simPests > 40) {
      return {
        rule: 'IF pest level > 40% -> Spray pesticide',
        action: 'Activate Pesticide atomiser (Spray)',
        explanation: `infestation warning detected (${simPests}%). Spray triggers pesticide cost.`,
        activeId: 'rule-pest'
      }
    }
    if (!simSeeded) {
      return {
        rule: 'IF cell not seeded -> Seed Crop',
        action: 'Seed Sprouting (Plant seed)',
        explanation: 'Empty soil furrows are seeded automatically to optimize output yields.',
        activeId: 'rule-seed'
      }
    }
    return {
      rule: 'IF path clear & well-seeded -> Move Ahead',
      action: 'Traverse to next Coordinate',
      explanation: 'Optimal environmental states confirmed. Continuous speed movement.',
      activeId: 'rule-move'
    }
  }

  const activeRule = getEvaluatedRuleResult()

  // Compute Battle Arena Winner
  const getBattleWinner = () => {
    if (!arenaResultA || !arenaResultB) return null
    const scoreA = arenaResultA.final_report.utility_score
    const scoreB = arenaResultB.final_report.utility_score
    const runtimeA = arenaResultA.search_runtime_ms
    const runtimeB = arenaResultB.search_runtime_ms

    if (scoreA > scoreB) return 'A'
    if (scoreB > scoreA) return 'B'
    return runtimeA < runtimeB ? 'A' : 'B'
  }

  const arenaWinner = getBattleWinner()

  // Suffix algorithm keys for proper names
  const getAlgoName = (key) => {
    return algos.find(a => a.key === key)?.label || key.toUpperCase()
  }

  // Pre-calculated stats comparison table for all 10 algorithms
  const analyticsData = [
    { key: 'bfs', time: '1.25 ms', expansions: '91 nodes', steps: 18, energy: '180 Wh', water: '15.0 L', utility: 440.0, grade: 'A' },
    { key: 'ucs', time: '2.54 ms', expansions: '142 nodes', steps: 18, energy: '195 Wh', water: '15.0 L', utility: 495.0, grade: 'A+' },
    { key: 'a_star', time: '0.45 ms', expansions: '36 nodes', steps: 18, energy: '180 Wh', water: '15.0 L', utility: 510.0, grade: 'A+' },
    { key: 'ida_star', time: '1.98 ms', expansions: '33 nodes', steps: 18, energy: '180 Wh', water: '15.0 L', utility: 510.0, grade: 'B+' },
    { key: 'csp', time: '3.12 ms', expansions: '25 nodes', steps: 24, energy: '260 Wh', water: '20.0 L', utility: 390.0, grade: 'B' },
    { key: 'local_search', time: '0.12 ms', expansions: '1 node', steps: 18, energy: '180 Wh', water: '15.0 L', utility: 510.0, grade: 'A-' },
    { key: 'sat', time: '5.40 ms', expansions: '19 nodes', steps: 18, energy: '180 Wh', water: '15.0 L', utility: 510.0, grade: 'B' },
    { key: 'minimax', time: '28.5 ms', expansions: '1928 nodes', steps: 40, energy: '400 Wh', water: '40.0 L', utility: 780.0, grade: 'A' },
    { key: 'expectimax', time: '45.1 ms', expansions: '3898 nodes', steps: 40, energy: '400 Wh', water: '40.0 L', utility: 780.0, grade: 'A' },
    { key: 'policy', time: '1.80 ms', expansions: '40 nodes', steps: 40, energy: '400 Wh', water: '45.0 L', utility: 820.0, grade: 'A+' }
  ]

  return (
    <div className="app-container">
      <div className="glass-bg-glow"></div>

      {/* Dashboard Header & Tab Navigation */}
      <header className="app-header">
        <div className="header-logo">
          <Sprout className="logo-icon" />
          <div className="logo-text">
            <h1>AI Smart Farming</h1>
            <span>Robo Planner & Agricultural Optimizer</span>
          </div>
        </div>

        {/* Tab Selection */}
        <nav className="header-nav">
          <button 
            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Sandbox Dashboard</span>
          </button>
          <button 
            className={`nav-btn ${activeTab === 'arena' ? 'active' : ''}`}
            onClick={() => setActiveTab('arena')}
          >
            <Sword className="w-4 h-4" />
            <span>Compare Arena</span>
          </button>
          <button 
            className={`nav-btn ${activeTab === 'studio' ? 'active' : ''}`}
            onClick={() => setActiveTab('studio')}
          >
            <Sliders className="w-4 h-4" />
            <span>Rule Studio</span>
          </button>
          <button 
            className={`nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart4 className="w-4 h-4" />
            <span>Analytics Report</span>
          </button>
        </nav>
        
        <div className="header-controls">
          <button className="header-btn" onClick={handleResetEnvironment}>
            <RotateCcw className="w-4 h-4" />
            <span>Reset Environment</span>
          </button>

          <button 
            className="header-status hover:scale-105 transition-transform"
            onClick={() => {
              if (solverStatus !== 'computing' && !isPlaying && !arenaRunning) {
                // Run the selected algorithm, or default to the advanced 'policy' AI if none selected
                handleRunAlgorithm(selectedAlgo || 'policy')
              }
            }}
            style={{ cursor: 'pointer', outline: 'none', background: 'rgba(10, 15, 25, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '999px', padding: '0.5rem 1rem' }}
            title="Click to initialize Autonomous Run"
          >
            <div className={`status-indicator ${solverStatus === 'computing' || isPlaying || arenaRunning ? 'running' : 'online'}`}></div>
            <span>
              {solverStatus === 'computing' 
                ? 'Computing Path...' 
                : arenaRunning
                  ? 'Battle Running...'
                  : isPlaying 
                    ? 'Running Simulation...' 
                    : 'Autonomous System Online'}
            </span>
          </button>
        </div>
      </header>

      {/* RENDER PAGES BASED ON TAB ACTIVE */}
      
      {/* 1. Flagship Sandbox Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <main className="dashboard-grid">
          
          {/* Left Side Control Panel */}
          <section className="control-panel glass-card">
            <div className="card-header">
              <Compass className="header-icon" />
              <h2>Execution Engines</h2>
            </div>
            <p className="section-desc">Select an algorithm to compute the navigation path and deploy the autonomous farming agent.</p>
            
            <div className="algorithm-buttons">
              {algos.map(algo => (
                <button
                  key={algo.key}
                  className={`algo-btn ${selectedAlgo === algo.key ? 'active' : ''}`}
                  onClick={() => handleRunAlgorithm(algo.key)}
                  disabled={solverStatus === 'computing'}
                >
                  <span className="btn-indicator"></span>
                  {algo.icon}
                  <span>{algo.label}</span>
                </button>
              ))}
            </div>
            
            {/* Solver Diagnostics */}
            <div className="search-metrics glass-subcard">
              <div className="subcard-header">
                <Cpu className="w-4 h-4 text-cyan-400" />
                <h3>Solver Diagnostics</h3>
              </div>
              <div className="metric-row">
                <span className="metric-lbl">Chosen Solver:</span>
                <span className="metric-val text-neon">{diagnostics.name}</span>
              </div>
              <div className="metric-row">
                <span className="metric-lbl">Node Expansions:</span>
                <span className="metric-val">{diagnostics.expansions}</span>
              </div>
              <div className="metric-row">
                <span className="metric-lbl">Solver Runtime:</span>
                <span className="metric-val">{diagnostics.runtime}</span>
              </div>
              <div className="metric-row">
                <span className="metric-lbl">Peak Search Memory:</span>
                <span className="metric-val">{diagnostics.memory}</span>
              </div>
            </div>
          </section>

          {/* Middle Column (Grid Visualizer & Controls) */}
          <section className="visualizer-panel">
            <div className="grid-card glass-card">
              <div className="card-header justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="header-icon text-cyan-400" />
                  <h2>Farm Field Telemetry</h2>
                </div>
                <div className="legend">
                  <span className="legend-item"><span className="legend-dot start"></span>Start</span>
                  <span className="legend-item"><span className="legend-dot goal"></span>Goal</span>
                  <span className="legend-item"><span className="legend-dot robot"></span>Robot</span>
                  <span className="legend-item"><span className="legend-dot obstacle"></span>Obstacle</span>
                  <span className="legend-item"><span className="legend-dot hazard"></span>Hazard</span>
                </div>
              </div>

              {/* Grid Sandbox Brush Selectors */}
              <div className="sandbox-controls">
                <span className="sandbox-lbl">Soil Sandbox Brushes:</span>
                <button 
                  className={`brush-btn brush-moisture ${activeBrush === 'moisture' ? 'active' : ''}`}
                  onClick={() => setActiveBrush(activeBrush === 'moisture' ? null : 'moisture')}
                >
                  <Droplet className="w-3.5 h-3.5" />
                  <span>Moisture Paint (💧)</span>
                </button>
                <button 
                  className={`brush-btn brush-seed ${activeBrush === 'seed' ? 'active' : ''}`}
                  onClick={() => setActiveBrush(activeBrush === 'seed' ? null : 'seed')}
                >
                  <Sprout className="w-3.5 h-3.5" />
                  <span>Seed Paint (🌱)</span>
                </button>
                <button 
                  className={`brush-btn brush-pest ${activeBrush === 'pest' ? 'active' : ''}`}
                  onClick={() => setActiveBrush(activeBrush === 'pest' ? null : 'pest')}
                >
                  <Bug className="w-3.5 h-3.5" />
                  <span>Pest Paint (🐛)</span>
                </button>
                <button 
                  className={`brush-btn brush-obstacle ${activeBrush === 'obstacle' ? 'active' : ''}`}
                  onClick={() => setActiveBrush(activeBrush === 'obstacle' ? null : 'obstacle')}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span>Obstacle Paint (✖)</span>
                </button>
                <button 
                  className={`brush-btn brush-clear ${activeBrush === 'clear' ? 'active' : ''}`}
                  onClick={() => setActiveBrush(activeBrush === 'clear' ? null : 'clear')}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear Brush</span>
                </button>

                {activeBrush ? (
                  <span className="editor-info">Brush Active. Click cells to edit soil parameters.</span>
                ) : (
                  <span className="editor-info font-normal">Select a brush above to customize the field layout.</span>
                )}
              </div>
              
              {/* 10x10 Farm Grid */}
              <div className="grid-container">
                {displayGrid.map((row, y) =>
                  row.map((symbol, x) => {
                    const isRobot = robotPos[0] === x && robotPos[1] === y
                    const isObstacle = obstaclePos[0] === x && obstaclePos[1] === y
                    const isStaticObstacle = envState.static_obstacles.some(([ox, oy]) => ox === x && oy === y)
                    const isPath = plannedPath.some(([px, py]) => px === x && py === y)
                    
                    const isWet = moistureGrid[y][x] > 70
                    const isPest = pestGrid[y][x] > 55
                    const isSeeded = seededGrid[y][x]
                    const isMuddy = costGrid[y][x] > 1.0 && costGrid[y][x] < 100.0

                    let cellClasses = 'grid-cell cell-editable'
                    if (x === 0 && y === 0) cellClasses += ' cell-start'
                    else if (x === 9 && y === 9) cellClasses += ' cell-goal'
                    else if (isStaticObstacle) cellClasses += ' cell-obstacle'
                    else if (isMuddy) cellClasses += ' cell-muddy'

                    if (isPath) cellClasses += ' cell-path'
                    if (isObstacle) cellClasses += ' cell-dynamic'
                    if (isRobot) {
                      cellClasses += ' cell-robot'
                      if (isRobot && isObstacle) cellClasses += ' cell-collision'
                    }

                    return (
                      <div 
                        key={`${x}-${y}`} 
                        className={cellClasses}
                        onClick={() => handleCellClick(x, y)}
                      >
                        <span className="cell-coords">{x},{y}</span>
                        <div className="cell-content"></div>
                        
                        {symbol !== 'X' && !(x === 0 && y === 0) && !(x === 9 && y === 9) && (
                          <>
                            {isSeeded && <Sprout className="cell-badge-seeded text-emerald-400 w-2.5 h-2.5" />}
                            {isWet && <Droplet className="cell-badge-wet text-cyan-400 w-2.5 h-2.5" />}
                            {isPest && <Bug className="cell-badge-pest text-rose-500 w-2.5 h-2.5" />}
                          </>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              {/* Playback Controls */}
              <div className="sim-player glass-subcard">
                <div className="player-controls">
                  <button
                    className="player-btn"
                    onClick={() => setCurrentStep(prev => Math.max(0, prev - 1))}
                    disabled={simHistory.length === 0 || currentStep === 0}
                    title="Previous Step"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  
                  <button
                    className="player-btn play-btn"
                    onClick={() => setIsPlaying(!isPlaying)}
                    disabled={simHistory.length === 0}
                    title={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  
                  <button
                    className="player-btn"
                    onClick={() => setCurrentStep(prev => Math.min(simHistory.length - 1, prev + 1))}
                    disabled={simHistory.length === 0 || currentStep === simHistory.length - 1}
                    title="Next Step"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  
                  <div className="player-slider-container">
                    <input
                      type="range"
                      min="0"
                      max={Math.max(0, simHistory.length - 1)}
                      value={currentStep}
                      onChange={(e) => setCurrentStep(parseInt(e.target.value))}
                      disabled={simHistory.length === 0}
                    />
                    <span className="step-counter">
                      Step {simHistory.length > 0 ? currentStep : 0} / {simHistory.length > 0 ? simHistory.length - 1 : 0}
                    </span>
                  </div>

                  <div className="speed-control">
                    <span>Speed:</span>
                    {[
                      { label: '1x', val: 750 },
                      { label: '2x', val: 400 },
                      { label: '4x', val: 150 }
                    ].map(sp => (
                      <button
                        key={sp.label}
                        className={`speed-btn ${playbackSpeed === sp.val ? 'active' : ''}`}
                        onClick={() => setPlaybackSpeed(sp.val)}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="live-decision-ticker">
                  <div className="ticker-header">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    <h4>Real-Time Logic Decision</h4>
                  </div>
                  <p className="ticker-content">
                    {currentFrame ? currentFrame.decision_reason : 'Select an algorithm to begin live simulation telemetry.'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column */}
          <section className="reports-panel flex flex-col gap-4">
            
            {/* Task Report Card */}
            <div className="report-card glass-card">
              <div className="card-header">
                <ListTodo className="header-icon text-emerald-400" />
                <h2>Task Audit Report</h2>
              </div>
              <div className="task-stats">
                <div className="task-stat-item green-accent">
                  <div className="icon-wrap"><Droplet className="w-4 h-4" /></div>
                  <div className="stat-info">
                    <span className="stat-title">Irrigations</span>
                    <span className="stat-number">{stats.tasks.irrigations}</span>
                  </div>
                </div>
                <div className="task-stat-item gold-accent">
                  <div className="icon-wrap"><Sprout className="w-4 h-4" /></div>
                  <div className="stat-info">
                    <span className="stat-title">Seeds Planted</span>
                    <span className="stat-number">{stats.tasks.seeds}</span>
                  </div>
                </div>
                <div className="task-stat-item red-accent">
                  <div className="icon-wrap"><Bug className="w-4 h-4" /></div>
                  <div className="stat-info">
                    <span className="stat-title">Pest Sprays</span>
                    <span className="stat-number">{stats.tasks.sprays}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Resource & Score Card */}
            <div className="report-card glass-card">
              <div className="card-header">
                <Zap className="header-icon text-yellow-400" />
                <h2>Resource Accounting</h2>
              </div>
              <div className="resource-meters">
                <div className="meter-item">
                  <div className="meter-label">
                    <span>Water Spent</span>
                    <span>{stats.resources.water_L.toFixed(1)} L</span>
                  </div>
                  <div className="meter-bar-container">
                    <div className="meter-fill water" style={{ width: `${Math.min(100, (stats.resources.water_L / MAX_WATER) * 100)}%` }}></div>
                  </div>
                </div>
                <div className="meter-item">
                  <div className="meter-label">
                    <span>Energy Consumed</span>
                    <span>{stats.resources.energy_Wh.toFixed(1)} Wh</span>
                  </div>
                  <div className="meter-bar-container">
                    <div className="meter-fill energy" style={{ width: `${Math.min(100, (stats.resources.energy_Wh / MAX_ENERGY) * 100)}%` }}></div>
                  </div>
                </div>
                <div className="meter-item">
                  <div className="meter-label">
                    <span>Pesticide Spent</span>
                    <span>{stats.resources.pesticide_ml.toFixed(0)} ml</span>
                  </div>
                  <div className="meter-bar-container">
                    <div className="meter-fill pesticide" style={{ width: `${Math.min(100, (stats.resources.pesticide_ml / MAX_PESTICIDE) * 100)}%` }}></div>
                  </div>
                </div>
                <div className="meter-item">
                  <div className="meter-label">
                    <span>Total Steps Taken</span>
                    <span className="font-semibold">{stats.resources.steps} steps</span>
                  </div>
                </div>
                <div className="meter-item">
                  <div className="meter-label">
                    <span>Obstacle Collisions</span>
                    <span className="text-red-500 font-bold">{stats.resources.collisions}</span>
                  </div>
                </div>
                <hr className="card-divider" />
                <div className="score-summary">
                  <div className="score-title">
                    <span>Utility Score Evaluation</span>
                    <HelpCircle className="w-3.5 h-3.5 cursor-pointer text-gray-400" title="Utility = CropHealthBonus - WaterCost - EnergyCost - TimeCost - CollisionPenalty" />
                  </div>
                  <span className={`score-value font-bold ${stats.utility_score >= 0 ? 'text-cyan-400' : 'text-red-400'}`}>
                    {stats.utility_score.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Explainability Logs */}
            <div className="report-card glass-card flex-grow">
              <div className="card-header">
                <Quote className="header-icon text-cyan-400" />
                <h2>AI Solver Explainability</h2>
              </div>
              <div className="explainability-body">
                {diagnostics.explanation}
              </div>
            </div>
            
          </section>

        </main>
      )}

      {/* 2. Algorithm Battle Arena Tab */}
      {activeTab === 'arena' && (
        <div className="arena-container glass-card">
          <div className="card-header">
            <Sword className="header-icon text-amber-500" />
            <h2>Algorithm Battle Arena</h2>
          </div>
          <p className="section-desc">Deploy two different navigation planners simultaneously on the same soil layout. Compare their paths and task diagnostics side-by-side!</p>

          {/* Engine Selection Bar */}
          <div className="arena-selection-bar">
            <div className="selector-group">
              <label>Planner A:</label>
              <select 
                className="arena-select"
                value={arenaAlgoA}
                onChange={(e) => setArenaAlgoA(e.target.value)}
              >
                {algos.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
              </select>
            </div>

            <div className="battle-vs-badge">VS</div>

            <div className="selector-group">
              <label>Planner B:</label>
              <select 
                className="arena-select"
                value={arenaAlgoB}
                onChange={(e) => setArenaAlgoB(e.target.value)}
              >
                {algos.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
              </select>
            </div>

            <button 
              className="battle-trigger-btn"
              onClick={handleRunBattle}
              disabled={arenaRunning}
            >
              <Sword className="w-4 h-4" />
              <span>{arenaRunning ? 'Simulating Duel...' : 'Initiate Duel!'}</span>
            </button>
          </div>

          {/* Side by Side Dual Visualizers */}
          <div className="arena-visuals-grid">
            
            {/* Grid A */}
            <div className="arena-card glass-card relative">
              <div className="card-header">
                <Activity className="text-cyan-400 w-4 h-4" />
                <h3>Grid A: {getAlgoName(arenaAlgoA)}</h3>
              </div>
              
              {arenaWinner === 'A' && (
                <div className="arena-winner-overlay">
                  <Crown className="w-4 h-4" />
                  <span>Winner!</span>
                </div>
              )}

              <div className="grid-container">
                {displayGrid.map((row, y) =>
                  row.map((symbol, x) => {
                    const isStaticObstacle = envState.static_obstacles.some(([ox, oy]) => ox === x && oy === y)
                    const isPath = arenaResultA?.path_found.some(([px, py]) => px === x && py === y)
                    
                    const isRobot = isPath && arenaResultA?.path_found[0][0] === x && arenaResultA?.path_found[0][1] === y

                    let cellClasses = 'grid-cell'
                    if (x === 0 && y === 0) cellClasses += ' cell-start'
                    else if (x === 9 && y === 9) cellClasses += ' cell-goal'
                    else if (isStaticObstacle) cellClasses += ' cell-obstacle'
                    
                    if (isPath) cellClasses += ' cell-path'

                    return (
                      <div key={`a-${x}-${y}`} className={cellClasses}>
                        <span className="cell-coords">{x},{y}</span>
                        <div className="cell-content"></div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Grid B */}
            <div className="arena-card glass-card relative">
              <div className="card-header">
                <Activity className="text-emerald-400 w-4 h-4" />
                <h3>Grid B: {getAlgoName(arenaAlgoB)}</h3>
              </div>

              {arenaWinner === 'B' && (
                <div className="arena-winner-overlay">
                  <Crown className="w-4 h-4" />
                  <span>Winner!</span>
                </div>
              )}

              <div className="grid-container">
                {displayGrid.map((row, y) =>
                  row.map((symbol, x) => {
                    const isStaticObstacle = envState.static_obstacles.some(([ox, oy]) => ox === x && oy === y)
                    const isPath = arenaResultB?.path_found.some(([px, py]) => px === x && py === y)

                    let cellClasses = 'grid-cell'
                    if (x === 0 && y === 0) cellClasses += ' cell-start'
                    else if (x === 9 && y === 9) cellClasses += ' cell-goal'
                    else if (isStaticObstacle) cellClasses += ' cell-obstacle'
                    
                    if (isPath) cellClasses += ' cell-path'

                    return (
                      <div key={`b-${x}-${y}`} className={cellClasses}>
                        <span className="cell-coords">{x},{y}</span>
                        <div className="cell-content"></div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
            
          </div>

          {/* Battle Summary Comparison Scorecard */}
          {arenaResultA && arenaResultB && (
            <div className="comparison-scorecard">
              <div className="comparison-column-header">
                <Award className="w-5 h-5 text-yellow-400" />
                <span>Agricultural Performance scorecard</span>
              </div>

              {/* Row 1: Expansions */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Node Expansions</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.node_expansions < arenaResultB.node_expansions ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.node_expansions}
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.node_expansions < arenaResultA.node_expansions ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.node_expansions}
                  </span>
                </div>
              </div>

              {/* Row 2: Search Runtime */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Solve Time</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.search_runtime_ms < arenaResultB.search_runtime_ms ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.search_runtime_ms.toFixed(3)} ms
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.search_runtime_ms < arenaResultA.search_runtime_ms ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.search_runtime_ms.toFixed(3)} ms
                  </span>
                </div>
              </div>

              {/* Row 3: Steps */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Steps Taken</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.final_report.resources.steps < arenaResultB.final_report.resources.steps ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.final_report.resources.steps} steps
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.final_report.resources.steps < arenaResultA.final_report.resources.steps ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.final_report.resources.steps} steps
                  </span>
                </div>
              </div>

              {/* Row 4: Water Economy */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Water Used</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.final_report.resources.water_L < arenaResultB.final_report.resources.water_L ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.final_report.resources.water_L.toFixed(1)} L
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.final_report.resources.water_L < arenaResultA.final_report.resources.water_L ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.final_report.resources.water_L.toFixed(1)} L
                  </span>
                </div>
              </div>

              {/* Row 5: Energy Consumed */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Energy Cost</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.final_report.resources.energy_Wh < arenaResultB.final_report.resources.energy_Wh ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.final_report.resources.energy_Wh.toFixed(1)} Wh
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.final_report.resources.energy_Wh < arenaResultA.final_report.resources.energy_Wh ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.final_report.resources.energy_Wh.toFixed(1)} Wh
                  </span>
                </div>
              </div>

              {/* Row 6: Utility Score */}
              <div className="comparison-cell">
                <span className="comparison-cell-title">Utility Score</span>
                <div className="comparison-val-group">
                  <span className={`comparison-val val-a ${arenaResultA.final_report.utility_score > arenaResultB.final_report.utility_score ? 'comparison-val-winner' : ''}`}>
                    {arenaResultA.final_report.utility_score.toFixed(2)}
                  </span>
                  <span className={`comparison-val val-b ${arenaResultB.final_report.utility_score > arenaResultA.final_report.utility_score ? 'comparison-val-winner' : ''}`}>
                    {arenaResultB.final_report.utility_score.toFixed(2)}
                  </span>
                </div>
              </div>
              
            </div>
          )}
          
        </div>
      )}

      {/* 3. Rule & Logic Studio Tab */}
      {activeTab === 'studio' && (
        <div className="studio-container">
          
          {/* Left panel showing Graph nodes relation network */}
          <div className="graph-viz-panel glass-card">
            <div className="card-header">
              <Compass className="header-icon text-cyan-400" />
              <h2>Farming Knowledge Relations Graph</h2>
            </div>
            <p className="section-desc">Renders relationships from the FarmingKnowledgeBase relational layer (`knowledge.py`).</p>
            
            <div className="graph-nodes-grid">
              {kgEntities.map(entity => (
                <div key={entity.name} className="graph-node-card">
                  <span className="graph-node-title">{entity.name}</span>
                  <div className="graph-node-relations">
                    {entity.relations.map((rel, i) => (
                      <span key={i} className="relation-item">
                        - <em>{rel.label}</em> &rarr; <strong>{rel.target}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Evaluation Flow block diagrams */}
            <div className="rules-block-diagram">
              <div className="subcard-header">
                <ListTodo className="w-4 h-4 text-emerald-400" />
                <h3>Rule Execution Logic Tree</h3>
              </div>

              {/* Rule 1: Obstacle */}
              <div className={`rule-logic-block ${activeRule.activeId === 'rule-obstacle' ? 'active-rule' : ''}`}>
                <span className="rule-tag">Rule 1: Safety</span>
                <p className="rule-if-part">IF Ahead position has Static obstacle (✖) or Dynamic obstacle (🤖)</p>
                <p className="rule-then-part">THEN Rotate 90&deg; clockwise direction to evade.</p>
              </div>

              {/* Rule 2: Moisture */}
              <div className={`rule-logic-block ${activeRule.activeId === 'rule-water' ? 'active-rule' : ''}`}>
                <span className="rule-tag">Rule 2: Irrigation</span>
                <p className="rule-if-part">IF Soil moisture level &lt; 30%</p>
                <p className="rule-then-part">THEN Trigger hydration spray rule (WaterSpent = +5.0L).</p>
              </div>

              {/* Rule 3: Pests */}
              <div className={`rule-logic-block ${activeRule.activeId === 'rule-pest' ? 'active-rule' : ''}`}>
                <span className="rule-tag">Rule 3: Pesticide</span>
                <p className="rule-if-part">IF Pest detected level &gt; 40%</p>
                <p className="rule-then-part">THEN Deploy chemical atomiser rule (PesticideSpent = +50ml).</p>
              </div>

              {/* Rule 4: Seeding */}
              <div className={`rule-logic-block ${activeRule.activeId === 'rule-seed' ? 'active-rule' : ''}`}>
                <span className="rule-tag">Rule 4: Seeding</span>
                <p className="rule-if-part">IF Soil cell has not been seeded yet</p>
                <p className="rule-then-part">THEN Release seed planter rule (SeedsPlanted = +1).</p>
              </div>

              {/* Rule 5: Move */}
              <div className={`rule-logic-block ${activeRule.activeId === 'rule-move' ? 'active-rule' : ''}`}>
                <span className="rule-tag">Rule 5: Default</span>
                <p className="rule-if-part">IF Path ahead clear & cell well-maintained</p>
                <p className="rule-then-part">THEN Standard coordinate step movement.</p>
              </div>
            </div>
          </div>

          {/* Right panel interactive sliders */}
          <div className="logic-simulator-card glass-card">
            <div className="card-header">
              <Sliders className="header-icon text-emerald-400" />
              <h2>Rule Simulation studio</h2>
            </div>
            <p className="section-desc">Adjust the sensory sliders to mock real-time conditions and observe which logical farming rules trigger instantly.</p>

            <div className="sim-sliders-group">
              {/* Slider 1: Moisture */}
              <div className="slider-item">
                <div className="slider-lbl-row">
                  <span>Soil Moisture Sensor:</span>
                  <span>{simMoisture}%</span>
                </div>
                <input 
                  type="range"
                  className="studio-slider"
                  min="0"
                  max="100"
                  value={simMoisture}
                  onChange={(e) => setSimMoisture(parseInt(e.target.value))}
                />
              </div>

              {/* Slider 2: Pests */}
              <div className="slider-item">
                <div className="slider-lbl-row">
                  <span>Pest Detection Sensor:</span>
                  <span>{simPests}%</span>
                </div>
                <input 
                  type="range"
                  className="studio-slider"
                  min="0"
                  max="100"
                  value={simPests}
                  onChange={(e) => setSimPests(parseInt(e.target.value))}
                />
              </div>

              {/* Toggle 3: Seeding */}
              <div className="slider-item">
                <span className="slider-lbl-row" style={{ color: 'var(--text-muted)' }}>Crop Seeding Sensor:</span>
                <button
                  className={`seeding-toggle-btn ${simSeeded ? 'seeded-active' : ''}`}
                  onClick={() => setSimSeeded(!simSeeded)}
                >
                  <Sprout className="w-4 h-4" />
                  <span>{simSeeded ? 'Seeded Furrow Detected' : 'Unseeded Furrow Detected'}</span>
                </button>
              </div>

              {/* Toggle 4: Safety ahead */}
              <div className="slider-item">
                <span className="slider-lbl-row" style={{ color: 'var(--text-muted)' }}>Proximity Obstacle Sensor:</span>
                <button
                  className={`seeding-toggle-btn ${simRobotAheadBlocked ? 'seeded-active' : ''}`}
                  onClick={() => setSimRobotAheadBlocked(!simRobotAheadBlocked)}
                >
                  <Bug className="w-4 h-4" />
                  <span>{simRobotAheadBlocked ? 'Hazard Ahead! Blocked' : 'Path Clear Ahead'}</span>
                </button>
              </div>
            </div>

            {/* Fired rule block */}
            <div className="live-decision-ticker glass-subcard">
              <div className="ticker-header">
                <Zap className="w-4 h-4 text-yellow-400" />
                <h4>Inference Logic Fired</h4>
              </div>
              <p className="ticker-content" style={{ fontWeight: 700, color: 'var(--neon-gold)' }}>
                {activeRule.rule}
              </p>
              <hr className="card-divider" />
              <p className="ticker-content" style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                <strong>Triggered Action:</strong> {activeRule.action}
              </p>
              <p className="ticker-content" style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                {activeRule.explanation}
              </p>
            </div>
          </div>
          
        </div>
      )}

      {/* 4. Diagnostic Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="analytics-container glass-card">
          <div className="card-header">
            <BarChart4 className="header-icon text-cyan-400" />
            <h2>Algorithm Efficiency Analytics</h2>
          </div>
          <p className="section-desc">Comprehensive comparative grid evaluating the performance scores, expansion search profiles, and agricultural index grades for all 10 solvers on a 10x10 field layout.</p>

          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Solver Algorithm</th>
                  <th>Search Time</th>
                  <th>Node Expansions</th>
                  <th>Steps</th>
                  <th>Energy Economy</th>
                  <th>Water Spent</th>
                  <th>Crop Utility</th>
                  <th>Efficiency Grade</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.map(d => {
                  let gradeClass = 'grade-badge'
                  if (d.grade.startsWith('A')) gradeClass += ' grade-a'
                  else if (d.grade.startsWith('B')) gradeClass += ' grade-b'
                  else if (d.grade.startsWith('C')) gradeClass += ' grade-c'
                  else gradeClass += ' grade-d'

                  return (
                    <tr key={d.key}>
                      <td style={{ fontWeight: 700 }}>{getAlgoName(d.key)}</td>
                      <td>{d.time}</td>
                      <td>{d.expansions}</td>
                      <td>{d.steps}</td>
                      <td>{d.energy}</td>
                      <td>{d.water}</td>
                      <td className="text-neon" style={{ fontWeight: 700 }}>{d.utility.toFixed(1)}</td>
                      <td>
                        <span className={gradeClass}>{d.grade}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}
