import time
import os
from flask import Flask, render_template, jsonify, send_from_directory
from environment import FarmEnvironment
from knowledge import FarmingKnowledgeBase
from reports import FarmingReportTracker

from algorithms import bfs, dfs, ucs, a_star, ida_star, csp, local_search, sat, minimax, expectimax, policy, bayes, expectiminimax

app = Flask(__name__)

# Initialize single global environment (resettable)
env = FarmEnvironment()

def run_step_by_step_simulation(algo_name, planned_path):
    """
    Simulates the robot walking along the planned path step-by-step.
    At each step:
      1. Robot moves.
      2. Dynamic obstacle moves randomly.
      3. Proximity / collision warning is recorded if they overlap.
      4. Sensor readings are taken.
      5. Rule-based & Utility decision making executes tasks (Irrigate, Seed, Spray).
      6. Resource expenditures are compiled.
    """
    env.reset()  # Reset terrain, soil moisture, and pests
    tracker = FarmingReportTracker()
    kb = FarmingKnowledgeBase(env.start, env.goal, env.static_obstacles)
    
    # Store dynamic obstacle position
    dyn_pos = env.dynamic_obstacle_pos
    
    history = []
    
    # Capture initial state before moving
    initial_sensors = env.get_sensor_readings(env.start)
    grid_rep = env.get_grid_representation()
    
    history.append({
        'step': 0,
        'robot_pos': env.start,
        'dynamic_obstacle_pos': dyn_pos,
        'grid': grid_rep,
        'soil_moisture': [row[:] for row in env.soil_moisture],
        'pest_detected': [row[:] for row in env.pest_detected],
        'seeded': [row[:] for row in env.seeded],
        'terrain_cost': [row[:] for row in env.terrain_cost],
        'sensors': initial_sensors,
        'action_taken': 'None (Start)',
        'decision_reason': "Initialized robot at home base ('S'). System online.",
        'resources': tracker.get_summary()
    })
    
    # If no path was found, stop here
    if not planned_path:
        return history, tracker.get_summary()
        
    # Traverse the path step-by-step (skip start position)
    for idx, next_pos in enumerate(planned_path[1:], 1):
        # 1. Record movement
        sensors_before = env.get_sensor_readings(next_pos)
        tracker.record_movement(env.robot_pos, next_pos, sensors_before['cost'])
        
        # Update robot position
        env.robot_pos = next_pos
        kb.update_robot_position(next_pos)
        
        # 2. Move Dynamic Obstacle
        env.move_dynamic_obstacle()
        dyn_pos = env.dynamic_obstacle_pos
        
        # 3. Check for collision
        is_collision = (env.robot_pos == dyn_pos)
        if is_collision:
            tracker.record_collision(env.robot_pos)
            
        # 4. Sensor readings
        sensors = env.get_sensor_readings(env.robot_pos)
        
        # 5. Rule-based IF-THEN Decision Making
        action_taken = "None"
        reason = "Path is clear. Environment values normal."
        
        if env.robot_pos == env.goal:
            action_taken = "stop"
            reason = "IF goal reached -> Stop agricultural run."
        elif sensors['moisture'] < 30:
            action_taken = "irrigate"
            reason = f"IF soil moisture ({sensors['moisture']}%) < threshold (30%) -> Irrigate cell."
            env.perform_action(env.robot_pos, 'irrigate')
        elif sensors['pest'] > 40:
            action_taken = "spray"
            reason = f"IF pest infestation level ({sensors['pest']}%) > threshold (40%) -> Spray pesticide."
            env.perform_action(env.robot_pos, 'spray')
        elif not sensors['seeded']:
            action_taken = "seed"
            reason = f"IF soil cell is unseeded -> Seed crop."
            env.perform_action(env.robot_pos, 'seed')
            
        # Record task actions
        if action_taken in ['irrigate', 'spray', 'seed']:
            tracker.record_action(env.robot_pos, action_taken)
            
        # Calculate backup rules recommendation (using knowledge.py rule system)
        rule_eval = kb.evaluate_rules(env.robot_pos, 'E', env.get_grid_representation())
        
        # Get grid layout copy
        current_grid = env.get_grid_representation()
        
        # Record history state
        history.append({
            'step': idx,
            'robot_pos': env.robot_pos,
            'dynamic_obstacle_pos': dyn_pos,
            'grid': current_grid,
            'soil_moisture': [row[:] for row in env.soil_moisture],
            'pest_detected': [row[:] for row in env.pest_detected],
            'seeded': [row[:] for row in env.seeded],
            'terrain_cost': [row[:] for row in env.terrain_cost],
            'sensors': env.get_sensor_readings(env.robot_pos),
            'action_taken': action_taken.capitalize(),
            'decision_reason': reason,
            'backup_rule_suggestion': rule_eval['explanation'],
            'resources': tracker.get_summary()
        })
        
    return history, tracker.get_summary()

@app.route('/')
def home():
    """Serves the main React application entry point (index.html)."""
    return send_from_directory('dist', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serves the static assets for the React application."""
    if path != "" and os.path.exists('dist/' + path):
        return send_from_directory('dist', path)
    else:
        return send_from_directory('dist', 'index.html')

@app.route('/api/state')
def get_state():
    """Returns the current environment state."""
    return jsonify({
        'grid': env.get_grid_representation(),
        'soil_moisture': env.soil_moisture,
        'pest_detected': env.pest_detected,
        'seeded': env.seeded,
        'terrain_cost': env.terrain_cost,
        'dynamic_obstacle_pos': env.dynamic_obstacle_pos,
        'robot_pos': env.robot_pos
    })

@app.route('/api/reset')
def reset_state():
    """Resets the environment state and returns the new configuration."""
    env.reset()
    return jsonify({
        'grid': env.get_grid_representation(),
        'soil_moisture': env.soil_moisture,
        'pest_detected': env.pest_detected,
        'seeded': env.seeded,
        'terrain_cost': env.terrain_cost,
        'dynamic_obstacle_pos': env.dynamic_obstacle_pos,
        'robot_pos': env.robot_pos
    })

@app.route('/run/<algorithm>')
def run_algorithm(algorithm):
    """
    Executes the requested search/reasoning algorithm, performs step-by-step
    farming operations along the path, and returns complete report data as JSON.
    """
    # Dynamic reset for planning inputs
    env.reset()
    
    start = env.start
    goal = env.goal
    grid_rep = env.get_grid_representation()
    costs = env.terrain_cost
    moisture = env.soil_moisture
    pests = env.pest_detected
    
    algo_result = None
    algo_name = algorithm.upper()
    
    # 10 Algorithms Selection Menu
    if algorithm == 'bfs':
        algo_result = bfs.search(grid_rep, start, goal)
        algo_name = "Breadth-First Search (BFS)"
    elif algorithm == 'dfs':
        algo_result = dfs.search(grid_rep, start, goal)
        algo_name = "Depth-First Search (DFS)"
    elif algorithm == 'ucs':
        algo_result = ucs.search(grid_rep, start, goal, costs)
        algo_name = "Uniform Cost Search (UCS)"
    elif algorithm == 'a_star':
        algo_result = a_star.search(grid_rep, start, goal, costs, moisture)
        algo_name = "A* Search Heuristic"
    elif algorithm == 'ida_star':
        algo_result = ida_star.search(grid_rep, start, goal, costs)
        algo_name = "Iterative Deepening A* (IDA*)"
    elif algorithm == 'csp':
        algo_result = csp.search(grid_rep, start, goal, costs)
        algo_name = "CSP Backtracking (MRV + LCV + Forward Checking)"
    elif algorithm == 'local_search':
        algo_result = local_search.search(grid_rep, start, goal, costs)
        algo_name = "Local Search (Min-Conflicts)"
    elif algorithm == 'sat':
        algo_result = sat.search(grid_rep, start, goal, costs)
        algo_name = "SAT-based Boolean Constraint Solver"
    elif algorithm == 'minimax':
        algo_result = minimax.search(grid_rep, start, goal, costs, env.dynamic_obstacle_pos)
        algo_name = "Minimax Adversarial Evasion (Alpha-Beta Pruning)"
    elif algorithm == 'expectimax':
        algo_result = expectimax.search(grid_rep, start, goal, costs, env.dynamic_obstacle_pos)
        algo_name = "Expectimax Probabilistic Evasion"
    elif algorithm == 'policy':
        algo_result = policy.search(grid_rep, start, goal, costs, moisture, pests)
        algo_name = "Multi-Objective Policy Selection"
    elif algorithm == 'bayes':
        algo_result = bayes.search(grid_rep, start, goal, costs, moisture)
        algo_name = "Bayesian Probabilistic Inference"
    elif algorithm == 'expectiminimax':
        algo_result = expectiminimax.search(grid_rep, start, goal, costs, env.dynamic_obstacle_pos)
        algo_name = "Expectiminimax Evasion"
    else:
        return jsonify({'error': 'Algorithm not found'}), 400

    # Extract coordinates path
    path = algo_result['path']
    
    # Execute full agricultural simulation along the planned path
    simulation_history, resource_summary = run_step_by_step_simulation(algorithm, path)
    
    # Build complete return payload
    payload = {
        'algorithm_name': algo_name,
        'path_found': path,
        'node_expansions': algo_result['nodes_expanded'],
        'search_runtime_ms': algo_result['runtime'],
        'search_peak_memory': algo_result['peak_memory'],
        'search_explanation': algo_result['explanation'],
        'simulation_history': simulation_history,
        'final_report': resource_summary
    }
    
    return jsonify(payload)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
