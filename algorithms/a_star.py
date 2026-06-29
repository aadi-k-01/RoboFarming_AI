import time
import heapq

def search(grid, start, goal, terrain_costs, soil_moisture=None):
    """
    A* Search path planner.
    Uses f(n) = g(n) + h(n), where h(n) is the Manhattan distance
    augmented with soil condition heuristic (dryer/low-moisture zones have lower cost priorities).
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    def heuristic(pos):
        x, y = pos
        gx, gy = goal
        # Manhattan distance
        dist = abs(x - gx) + abs(y - gy)
        
        # Incorporate soil moisture into heuristic if available
        # Soil condition can be used to bias the search towards paths needing irrigation (soil < 30%)
        soil_bonus = 0.0
        if soil_moisture:
            moisture = soil_moisture[y][x]
            if moisture < 30:
                soil_bonus = -0.5  # Slight incentive to check dry areas
        return dist + soil_bonus

    # Priority queue stores: (f_score, g_score, counter, pos, path)
    pq = []
    counter = 0
    g_start = 0.0
    f_start = g_start + heuristic(start)
    heapq.heappush(pq, (f_start, g_start, counter, start, [start]))
    
    visited = {}
    nodes_expanded = 0
    max_pq_size = 1
    
    path_found = None
    cost_found = 0.0
    
    while pq:
        max_pq_size = max(max_pq_size, len(pq))
        f_score, g_score, _, (x, y), path = heapq.heappop(pq)
        
        if (x, y) in visited and visited[(x, y)] <= g_score:
            continue
        visited[(x, y)] = g_score
        
        if (x, y) == goal:
            path_found = path
            cost_found = g_score
            break
            
        nodes_expanded += 1
        
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X':
                    cell_cost = terrain_costs[ny][nx] if terrain_costs else 1.0
                    step_cost = cell_cost if cell_cost != 999.0 else 999.0
                    
                    if step_cost < 999.0:
                        new_g = g_score + step_cost
                        if (nx, ny) not in visited or new_g < visited[(nx, ny)]:
                            new_f = new_g + heuristic((nx, ny))
                            counter += 1
                            heapq.heappush(pq, (new_f, new_g, counter, (nx, ny), path + [(nx, ny)]))
                            
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    
    peak_memory = max_pq_size * 80 + len(visited) * 32
    
    if path_found:
        explanation = f"A* Search successfully routed a path of cost {cost_found:.2f} using Manhattan distance + soil priority heuristics."
    else:
        explanation = "A* Search failed to find a path to the goal."
        path_found = []
        
    return {
        'path': path_found,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
