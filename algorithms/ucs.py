import time
import heapq

def search(grid, start, goal, terrain_costs):
    """
    Uniform Cost Search (UCS) path planner.
    Finds the lowest cost path based on terrain traversal penalties.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    # Priority Queue: storing tuples of (cumulative_cost, node, path)
    # Using heapq with a counter to prevent coordinate comparison errors
    pq = []
    counter = 0
    heapq.heappush(pq, (0.0, counter, start, [start]))
    
    visited = {}  # pos -> minimum cost to reach
    nodes_expanded = 0
    max_pq_size = 1
    
    path_found = None
    cost_found = 0.0
    
    while pq:
        max_pq_size = max(max_pq_size, len(pq))
        cost, _, (x, y), path = heapq.heappop(pq)
        
        if (x, y) in visited and visited[(x, y)] <= cost:
            continue
        visited[(x, y)] = cost
        
        if (x, y) == goal:
            path_found = path
            cost_found = cost
            break
            
        nodes_expanded += 1
        
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X':
                    # Determine cost
                    cell_cost = terrain_costs[ny][nx] if terrain_costs else 1.0
                    step_cost = cell_cost if cell_cost != 999.0 else 999.0
                    
                    if step_cost < 999.0:
                        new_cost = cost + step_cost
                        if (nx, ny) not in visited or new_cost < visited[(nx, ny)]:
                            counter += 1
                            heapq.heappush(pq, (new_cost, counter, (nx, ny), path + [(nx, ny)]))
                            
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0  # in ms
    
    peak_memory = max_pq_size * 72 + len(visited) * 32
    
    if path_found:
        explanation = f"UCS found the optimal path of cost {cost_found:.2f} (covering {len(path_found)-1} steps). Path avoids high-cost muddy terrain."
    else:
        explanation = "UCS search failed. Goal cell is unreachable."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
