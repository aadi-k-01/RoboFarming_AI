import time
import sys

def search(grid, start, goal, terrain_costs=None):
    """
    Breadth-First Search (BFS) path planner.
    Finds the shortest path in terms of steps.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    queue = [[start]]
    visited = {start}
    nodes_expanded = 0
    max_queue_size = 1
    
    path_found = None
    
    while queue:
        max_queue_size = max(max_queue_size, len(queue))
        path = queue.pop(0)
        x, y = path[-1]
        
        if (x, y) == goal:
            path_found = path
            break
            
        nodes_expanded += 1
        
        # Directions: Up, Down, Left, Right
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                # Avoid static obstacles ('X')
                if grid[ny][nx] != 'X' and (nx, ny) not in visited:
                    visited.add((nx, ny))
                    queue.append(path + [(nx, ny)])
                    
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0  # in ms
    
    # Simulated peak memory representation
    peak_memory = max_queue_size * 64 + len(visited) * 24
    
    if path_found:
        explanation = f"BFS successfully found the shortest path of {len(path_found)-1} steps. Standard uniform cost assumed."
    else:
        explanation = "BFS search failed. The goal cell is unreachable due to static obstacle barriers."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
