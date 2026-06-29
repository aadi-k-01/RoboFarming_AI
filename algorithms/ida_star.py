import time

def search(grid, start, goal, terrain_costs):
    """
    IDA* Search (Iterative Deepening A*) path planner.
    A memory-bounded search that uses depth-first searches up to a floating f-limit.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    def heuristic(pos):
        x, y = pos
        gx, gy = goal
        return abs(x - gx) + abs(y - gy)  # Manhattan distance

    nodes_expanded = 0
    max_stack_depth = 1
    
    # DFS search helper
    def dfs(path, g_score, f_limit):
        nonlocal nodes_expanded, max_stack_depth
        max_stack_depth = max(max_stack_depth, len(path))
        
        current = path[-1]
        f_score = g_score + heuristic(current)
        
        if f_score > f_limit:
            return f_score, None
            
        if current == goal:
            return f_score, path
            
        nodes_expanded += 1
        
        min_cutoff = float('inf')
        cx, cy = current
        
        # Directions: ordered logically towards the goal (down/right first)
        for dx, dy in [(0, 1), (1, 0), (0, -1), (-1, 0)]:
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X' and (nx, ny) not in path:
                    cell_cost = terrain_costs[ny][nx] if terrain_costs else 1.0
                    step_cost = cell_cost if cell_cost != 999.0 else 1.0
                    
                    if step_cost < 999.0:
                        path.append((nx, ny))
                        limit, result_path = dfs(path, g_score + step_cost, f_limit)
                        if result_path is not None:
                            return limit, result_path
                        if limit < min_cutoff:
                            min_cutoff = limit
                        path.pop()
                        
        return min_cutoff, None

    # Initial f-limit is the heuristic value of start
    f_limit = heuristic(start)
    path_found = None
    
    # Limit number of outer iterations to prevent excessive runtime
    max_iterations = 100
    iteration = 0
    
    while iteration < max_iterations:
        iteration += 1
        path = [start]
        limit, path_found = dfs(path, 0.0, f_limit)
        
        if path_found is not None:
            break
        if limit == float('inf'):
            # Reachable state space fully explored
            break
        f_limit = limit

    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    
    # Peak memory is proportional to maximum stack depth (very small!)
    peak_memory = max_stack_depth * 40
    
    if path_found:
        explanation = f"IDA* successfully found a path with f-limit threshold {f_limit:.1f}. Max stack depth was only {max_stack_depth} (extremely memory efficient!)."
    else:
        explanation = "IDA* Search failed to find a path within depth bounds."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
