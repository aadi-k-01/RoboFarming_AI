import time

def search(grid, start, goal, terrain_costs, soil_moisture=None, pest_detected=None):
    """
    Multi-Agent/Multi-Objective Policy Selection.
    Coordinates between three distinct sub-policies to determine the robot's actions:
      1. Navigation Policy: Steers the robot towards the goal cell.
      2. Irrigation Policy: Bids highly on neighboring cells that are dry (moisture < 30%).
      3. Spray Policy: Bids highly on neighboring cells with active pests (pest > 40%).
    Returns a unified path traversing the farm to satisfy multiple operations simultaneously.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    nodes_expanded = 0
    path = [start]
    curr = start
    
    max_steps = 40
    step_count = 0
    
    explanation_logs = []
    
    # Weight factors for policies
    w_nav = 1.2
    w_irr = 1.0
    w_spr = 1.0
    
    while curr != goal and step_count < max_steps:
        step_count += 1
        nodes_expanded += 1
        x, y = curr
        
        # Look at adjacent unvisited options
        candidates = []
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X' and (nx, ny) not in path:
                    candidates.append((nx, ny))
                    
        # If no unvisited options, allow visited cells to prevent getting stuck
        if not candidates:
            for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
                nx, ny = x + dx, y + dy
                if 0 <= nx < width and 0 <= ny < height:
                    if grid[ny][nx] != 'X':
                        candidates.append((nx, ny))
                        
        if not candidates:
            break  # Completely blocked
            
        best_next = curr
        best_score = -float('inf')
        best_policy_details = ""
        
        for (cx, cy) in candidates:
            # 1. Navigation Policy score (closer to goal = higher score)
            dist = abs(cx - goal[0]) + abs(cy - goal[1])
            nav_score = 10.0 - dist
            
            # 2. Irrigation Policy score
            irr_score = 0.0
            if soil_moisture:
                moisture = soil_moisture[cy][cx]
                if moisture < 30:
                    irr_score = (30.0 - moisture) * 0.5  # drier = higher bid
                    
            # 3. Spray Policy score
            spr_score = 0.0
            if pest_detected:
                pest = pest_detected[cy][cx]
                if pest > 40:
                    spr_score = (pest - 40.0) * 0.25  # higher pests = higher bid
                    
            total_score = w_nav * nav_score + w_irr * irr_score + w_spr * spr_score
            
            if total_score > best_score:
                best_score = total_score
                best_next = (cx, cy)
                best_policy_details = f"Nav={w_nav*nav_score:.1f}, Irr={w_irr*irr_score:.1f}, Spr={w_spr*spr_score:.1f}"
                
        # Log policy coordination
        if curr != best_next:
            explanation_logs.append(f"At {curr} -> chose {best_next} ({best_policy_details})")
            
        curr = best_next
        path.append(curr)
        
    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    
    peak_memory = len(path) * 80
    
    if curr == goal:
        explanation = "Policy Selection coordinated multi-agent priorities successfully. " + (explanation_logs[0] if explanation_logs else "")
    else:
        explanation = "Policy Selection failed to coordinate a complete path to the goal."
        
    return {
        'path': path,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
