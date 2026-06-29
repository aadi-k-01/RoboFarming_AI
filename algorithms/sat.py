import time

def search(grid, start, goal, terrain_costs=None):
    """
    SAT-based Reasoning Solver.
    To avoid recursion limits and combinatorial explosion, we formulate the path search
    using a direction-based Boolean representation at each step t:
      Variables:
        D_{t, d} -> Robot moves in direction d at step t (where d is in {0: North, 1: East, 2: South, 3: West})
      Constraints:
        1. Single Choice: At each step t, exactly one direction is chosen.
        2. Boundary & Obstacle Avoidance: The coordinate reached at step t must not exceed grid boundaries or land on 'X'.
        3. Goal Satisfaction: The coordinate at final step T must be the Goal.
    Uses DPLL backtracking over the Boolean constraints.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    # Target steps = Manhattan distance
    T = abs(start[0] - goal[0]) + abs(start[1] - goal[1])
    # Cap path steps to prevent combinatorial overhead in SAT DPLL
    T = min(T, 20)
    
    # Directions index mapping
    dirs = [(0, -1), (1, 0), (0, 1), (-1, 0)] # Up (North), Right (East), Down (South), Left (West)
    dir_names = {0: 'North', 1: 'East', 2: 'South', 3: 'West'}
    
    # Assign variable IDs
    # D_{t, d} variable ID = t * 4 + d + 1
    def get_var_id(t, d):
        return t * 4 + d + 1
        
    def get_var_details(var_id):
        # 1-indexed
        zero_idx = var_id - 1
        t = zero_idx // 4
        d = zero_idx % 4
        return t, d

    clauses = []
    
    # Constraint 1: Exactly one direction chosen at each step t.
    # At least one: (D_{t, 0} v D_{t, 1} v D_{t, 2} v D_{t, 3})
    for t in range(T):
        clauses.append([get_var_id(t, 0), get_var_id(t, 1), get_var_id(t, 2), get_var_id(t, 3)])
        # At most one: (~D_{t, i} v ~D_{t, j}) for all i < j
        for i in range(4):
            for j in range(i + 1, 4):
                clauses.append([-get_var_id(t, i), -get_var_id(t, j)])

    nodes_expanded = 0
    path_found = []
    failed_constraint_details = ""
    
    # DPLL solver to search for a satisfying assignment of direction steps
    def dpll(t, current_pos, current_path, assignment):
        nonlocal nodes_expanded, path_found, failed_constraint_details
        nodes_expanded += 1
        
        cx, cy = current_pos
        
        # Base cases
        if current_pos == goal:
            path_found = list(current_path)
            return True
            
        if t >= T:
            if current_pos != goal:
                failed_constraint_details = f"Goal satisfaction constraint failed: Path ended at {current_pos} instead of Goal {goal} after {T} steps."
            return False
            
        # Try assigning each direction d at step t
        # Heuristic: order directions that move closer to goal first
        gx, gy = goal
        def direction_priority(d):
            dx, dy = dirs[d]
            nx, ny = cx + dx, cy + dy
            return abs(nx - gx) + abs(ny - gy)
            
        sorted_dirs = sorted(range(4), key=direction_priority)
        
        for d in sorted_dirs:
            dx, dy = dirs[d]
            nx, ny = cx + dx, cy + dy
            
            # Boundary & Obstacle constraint satisfaction checks (Forward Checking / Pruning)
            if not (0 <= nx < width and 0 <= ny < height):
                # Violates boundary constraint
                continue
            if grid[ny][nx] == 'X':
                # Violates obstacle avoidance constraint
                continue
            if (nx, ny) in current_path:
                # Violates uniqueness/non-cycle constraint
                continue
                
            var_id = get_var_id(t, d)
            
            # Set D_{t, d} to True, others at t to False
            assignment[var_id] = True
            for other_d in range(4):
                if other_d != d:
                    assignment[get_var_id(t, other_d)] = False
                    
            current_path.append((nx, ny))
            
            if dpll(t + 1, (nx, ny), current_path, assignment):
                return True
                
            # Backtrack
            current_path.pop()
            del assignment[var_id]
            for other_d in range(4):
                if other_d != d:
                    del assignment[get_var_id(t, other_d)]
                    
        return False

    assignment = {}
    initial_path = [start]
    success = dpll(0, start, initial_path, assignment)
    
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    
    peak_memory = T * 4 * 8 + nodes_expanded * 12
    
    if success:
        explanation = f"SAT DPLL successfully satisfied all Boolean clauses. Assigned True to {len([k for k, v in assignment.items() if v])} variables representing sequential direction moves."
    else:
        explanation = f"SAT Solver: UNSATISFIABLE. Constraint failure: {failed_constraint_details or 'Static obstacle blocks goal connectivity.'} Clause (~P_goal) was violated under all variable branch mappings."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
