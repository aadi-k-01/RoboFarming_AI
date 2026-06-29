import sys
import os
from environment import FarmEnvironment

def test_imports():
    print("Verifying Algorithm Imports...")
    try:
        from algorithms import bfs, ucs, a_star, ida_star, csp, local_search, sat, minimax, expectimax, policy
        print("[SUCCESS] All 10 algorithms imported successfully!")
    except Exception as e:
        print(f"[ERROR] Import failed: {e}")
        sys.exit(1)

def test_environment():
    print("Verifying Environment Setup...")
    env = FarmEnvironment()
    grid = env.get_grid_representation()
    assert len(grid) == 10, "Grid height must be 10"
    assert len(grid[0]) == 10, "Grid width must be 10"
    assert grid[0][0] == 'S', "Start node incorrect"
    assert grid[9][9] == 'G', "Goal node incorrect"
    print("[SUCCESS] Environment configuration matches specifications!")

def test_runs():
    print("Testing algorithm executions on environment...")
    from algorithms import bfs, ucs, a_star, ida_star, csp, local_search, sat, minimax, expectimax, policy
    
    env = FarmEnvironment()
    start = env.start
    goal = env.goal
    grid = env.get_grid_representation()
    costs = env.terrain_cost
    moisture = env.soil_moisture
    pests = env.pest_detected
    
    # 1. BFS
    res = bfs.search(grid, start, goal)
    print(f"  BFS path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expanded: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "BFS must find a path"
    
    # 2. UCS
    res = ucs.search(grid, start, goal, costs)
    print(f"  UCS path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, cost: {res['explanation']}")
    assert len(res['path']) > 0, "UCS must find a path"
    
    # 3. A*
    res = a_star.search(grid, start, goal, costs, moisture)
    print(f"  A* path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "A* must find a path"
    
    # 4. IDA*
    res = ida_star.search(grid, start, goal, costs)
    print(f"  IDA* path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "IDA* must find a path"
    
    # 5. CSP
    res = csp.search(grid, start, goal, costs)
    print(f"  CSP path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    
    # 6. Local Search
    res = local_search.search(grid, start, goal, costs)
    print(f"  Local Search path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "Local Search must return a path"
    
    # 7. SAT
    res = sat.search(grid, start, goal, costs)
    print(f"  SAT path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    
    # 8. Minimax
    res = minimax.search(grid, start, goal, costs, env.dynamic_obstacle_pos)
    print(f"  Minimax path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "Minimax must return a path"
    
    # 9. Expectimax
    res = expectimax.search(grid, start, goal, costs, env.dynamic_obstacle_pos)
    print(f"  Expectimax path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "Expectimax must return a path"
    
    # 10. Policy Selection
    res = policy.search(grid, start, goal, costs, moisture, pests)
    print(f"  Policy Selection path steps: {len(res['path'])-1 if res['path'] else 'Blocked'}, expansions: {res['nodes_expanded']}")
    assert len(res['path']) > 0, "Policy Selection must return a path"

    print("[SUCCESS] All 10 search/reasoning planners ran and returned reports successfully!")

if __name__ == '__main__':
    print("=== START AUTOMATED TESTING ===")
    test_imports()
    test_environment()
    test_runs()
    print("=== ALL DIAGNOSTICS COMPLETED SUCCESSFULLY ===")
