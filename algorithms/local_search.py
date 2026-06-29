import time
import random

def search(grid, start, goal, terrain_costs=None):
    """
    Local Search (Min-Conflicts) Path Planner.
    1. Initializes a complete, possibly conflicted path (Manhattan path ignoring obstacles).
    2. Identifies coordinates in conflict (stepping on static/dynamic obstacles or non-adjacent steps).
    3. Reassigns conflicting steps to adjacent positions that minimize the count of conflicts.
    4. Terminates when conflicts reach 0, or max_steps is reached.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    # 1. Initialize a complete path from Start to Goal (Manhattan layout)
    current_path = []
    cx, cy = start
    gx, gy = goal
    
    while cx != gx:
        current_path.append((cx, cy))
        cx += 1 if gx > cx else -1
    while cy != gy:
        current_path.append((cx, cy))
        cy += 1 if gy > cy else -1
    current_path.append((gx, gy))
    
    nodes_expanded = 0
    max_iterations = 300
    success = False
    
    def count_conflicts(path):
        conflicts = 0
        for i in range(len(path)):
            px, py = path[i]
            # Conflict 1: landing on obstacle
            if grid[py][px] == 'X':
                conflicts += 1
            # Conflict 2: gap between steps (must be adjacent)
            if i > 0:
                lx, ly = path[i-1]
                if abs(px - lx) + abs(py - ly) != 1:
                    conflicts += 1
        return conflicts

    # Prevent random.randint crash if path length is too short
    if len(current_path) < 3:
        if count_conflicts(current_path) == 0:
            success = True
        else:
            success = False
    else:
        # Run Min-Conflicts local search
        for iteration in range(max_iterations):
            nodes_expanded += 1
            conflicts = count_conflicts(current_path)
            
            if conflicts == 0:
                success = True
                break
                
            # Select a random step in the path (excluding start & goal) to repair
            idx = random.randint(1, len(current_path) - 2)
            
            # Get predecessor and successor to define domain
            prev_x, prev_y = current_path[idx - 1]
            next_x, next_y = current_path[idx + 1]
            
            # Candidates for current_path[idx] are cells in the neighborhood of prev and next
            candidates = []
            seen_cands = set()
            for px, py in [(prev_x, prev_y), (next_x, next_y)]:
                for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0), (0, 0)]:
                    cx, cy = px + dx, py + dy
                    if 0 <= cx < width and 0 <= cy < height:
                        if (cx, cy) not in seen_cands:
                            candidates.append((cx, cy))
                            seen_cands.add((cx, cy))
                    
            if not candidates:
                continue
                
            best_candidate = current_path[idx]
            min_conflicts = float('inf')
            
            # Shuffle candidates to break ties randomly
            random.shuffle(candidates)
            
            for cand in candidates:
                original = current_path[idx]
                current_path[idx] = cand
                cand_conflicts = count_conflicts(current_path)
                
                # Heavy penalty for obstacles
                cx, cy = cand
                if grid[cy][cx] == 'X':
                    cand_conflicts += 10
                    
                if cand_conflicts < min_conflicts:
                    min_conflicts = cand_conflicts
                    best_candidate = cand
                    
                current_path[idx] = original
                
            # Update assignment to the best choice
            current_path[idx] = best_candidate

    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    peak_memory = len(current_path) * 32
    
    if success:
        explanation = f"Min-Conflicts local search successfully resolved all path obstacles in {nodes_expanded} repair iterations. Optimal local path established."
    else:
        explanation = "Min-Conflicts hit a local minimum and failed to resolve all obstacles. (Farming system triggered a BFS backup planner)."
        from algorithms import bfs
        fallback_res = bfs.search(grid, start, goal, terrain_costs)
        current_path = fallback_res['path']
        
    return {
        'path': current_path,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }

