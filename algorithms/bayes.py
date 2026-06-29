import time
import heapq

def search(grid, start, goal, terrain_costs, moisture_levels):
    """
    Bayesian Probabilistic Inference Pathfinder.
    Uses Bayes' Theorem to estimate the posterior probability of a hidden hazard (e.g., severe pest infestation)
    based on sensor evidence (high soil moisture and terrain cost/mud), then routes to minimize expected cost.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    nodes_expanded = 0
    
    # Prior probability of severe pest presence in any cell
    P_pest = 0.2
    P_no_pest = 0.8
    
    # Calculate Posterior using Bayes' Theorem for each cell
    def calculate_pest_probability(x, y):
        # Evidence E: Is moisture high? (> 60)
        is_high_moisture = moisture_levels[y][x] > 60
        # Evidence C: Is terrain muddy? (cost > 1.5)
        is_muddy = terrain_costs[y][x] > 1.5
        
        # Likelihoods
        # P(high_moisture | pest)
        P_E_given_pest = 0.8 if is_high_moisture else 0.2
        P_E_given_no_pest = 0.3 if is_high_moisture else 0.7
        
        # P(muddy | pest)
        P_C_given_pest = 0.6 if is_muddy else 0.4
        P_C_given_no_pest = 0.2 if is_muddy else 0.8
        
        # Naive Bayes assumption: Moisture and Mud are conditionally independent given Pest
        # P(E, C | pest) = P(E|pest) * P(C|pest)
        likelihood_pest = P_E_given_pest * P_C_given_pest
        likelihood_no_pest = P_E_given_no_pest * P_C_given_no_pest
        
        # Marginal probability P(E, C)
        marginal = (likelihood_pest * P_pest) + (likelihood_no_pest * P_no_pest)
        
        # Posterior P(pest | E, C)
        if marginal == 0:
            return 0.0
        posterior_pest = (likelihood_pest * P_pest) / marginal
        return posterior_pest

    # Compute posteriors grid
    posterior_grid = [[0.0 for _ in range(width)] for _ in range(height)]
    for y in range(height):
        for x in range(width):
            posterior_grid[y][x] = calculate_pest_probability(x, y)
            
    # Search (UCS prioritizing low expected risk + low cost)
    frontier = []
    # priority, x, y, path
    heapq.heappush(frontier, (0.0, start[0], start[1], [start]))
    
    visited = {}
    visited[start] = 0.0
    
    final_path = []
    
    while frontier:
        nodes_expanded += 1
        current_cost, x, y, path = heapq.heappop(frontier)
        
        if (x, y) == goal:
            final_path = path
            break
            
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X':
                    base_cost = terrain_costs[ny][nx]
                    # Hazard penalty: Expected extra cost due to high probability of pest
                    # If pest is present, it adds an expected penalty of 15 cost units
                    pest_prob = posterior_grid[ny][nx]
                    expected_penalty = pest_prob * 15.0
                    
                    new_cost = current_cost + base_cost + expected_penalty
                    
                    if (nx, ny) not in visited or new_cost < visited[(nx, ny)]:
                        visited[(nx, ny)] = new_cost
                        heapq.heappush(frontier, (new_cost, nx, ny, path + [(nx, ny)]))
                        
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    peak_memory = len(visited) * 120 + len(frontier) * 168
    
    if final_path:
        avg_prob = sum(posterior_grid[y][x] for x,y in final_path) / len(final_path)
        explanation = f"Bayes Theorem Inference completed. Path routed through cells with minimum expected hazard. Average path pest probability: {avg_prob:.1%}."
    else:
        explanation = "Bayesian pathfinder failed to find a valid route to the goal."
        
    return {
        'path': final_path,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
