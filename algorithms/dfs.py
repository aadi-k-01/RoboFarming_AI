import time
import sys

def search(grid, start, goal, terrain_costs=None):
    """
    Depth-First Search (DFS) path planner.
    Explores paths deeply before backtracking.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    # Stack for DFS (LIFO)
    stack = [[start]]
    # Visited set
    visited = {start}
    nodes_expanded = 0
    max_stack_size = 1
    
    path_found = None
    
    while stack:
        max_stack_size = max(max_stack_size, len(stack))
        # Pop from the end of the list (LIFO)
        path = stack.pop()
        x, y = path[-1]
        
        if (x, y) == goal:
            path_found = path
            break
            
        nodes_expanded += 1
        
        # Directions: Up, Down, Left, Right
        # Reverse order of standard additions so that visually DFS favors certain directions first when popping
        for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                # Avoid static obstacles ('X')
                if grid[ny][nx] != 'X' and (nx, ny) not in visited:
                    visited.add((nx, ny))
                    stack.append(path + [(nx, ny)])
                    
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0  # in ms
    
    # Simulated peak memory representation
    peak_memory = max_stack_size * 64 + len(visited) * 24
    
    if path_found:
        explanation = f"DFS successfully found a path of {len(path_found)-1} steps, exploring deeply first."
    else:
        explanation = "DFS search failed. The goal cell is unreachable due to static obstacle barriers."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
