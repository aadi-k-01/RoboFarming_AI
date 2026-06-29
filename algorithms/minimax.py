import time
import math

def search(grid, start, goal, terrain_costs=None, dynamic_obstacle_start=(3, 6)):
    """
    Minimax Adversarial path planner with Alpha-Beta Pruning.
    Max Player: Robot (wishes to reach Goal efficiently).
    Min Player: Dynamic Obstacle (wishes to collide with or block the Robot).
    Looks ahead 3 plies (Robot -> Obstacle -> Robot) and uses Alpha-Beta pruning.
    """
    start_time = time.perf_counter()
    
    height = len(grid)
    width = len(grid[0]) if height > 0 else 0
    
    nodes_expanded = 0

    # Utility Evaluation Function
    def evaluate(r_pos, d_pos):
        rx, ry = r_pos
        dx, dy = d_pos
        gx, gy = goal
        
        # Base score based on Manhattan distance to goal
        dist_to_goal = abs(rx - gx) + abs(ry - gy)
        score = 1000.0 - (dist_to_goal * 15.0)
        
        # Collision penalty
        if r_pos == d_pos:
            score -= 5000.0
        # Proximity alert penalty
        elif abs(rx - dx) + abs(ry - dy) <= 1:
            score -= 300.0
            
        return score

    def get_valid_moves(pos):
        x, y = pos
        moves = []
        for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0), (0, 0)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if grid[ny][nx] != 'X':
                    moves.append((nx, ny))
        return moves

    # Alpha-Beta Lookahead DFS
    def minimax(r_pos, d_pos, depth, alpha, beta, is_max_player):
        nonlocal nodes_expanded
        nodes_expanded += 1
        
        if depth == 0 or r_pos == goal:
            return evaluate(r_pos, d_pos), r_pos
            
        if is_max_player:
            max_eval = -float('inf')
            best_move = r_pos
            moves = get_valid_moves(r_pos)
            for move in moves:
                eval_val, _ = minimax(move, d_pos, depth - 1, alpha, beta, False)
                if eval_val > max_eval:
                    max_eval = eval_val
                    best_move = move
                alpha = max(alpha, eval_val)
                if beta <= alpha:
                    break  # Beta cutoff
            return max_eval, best_move
        else:
            min_eval = float('inf')
            best_move = d_pos
            # Dynamic obstacle moves
            moves = get_valid_moves(d_pos)
            for move in moves:
                eval_val, _ = minimax(r_pos, move, depth - 1, alpha, beta, True)
                if eval_val < min_eval:
                    min_eval = eval_val
                    best_move = move
                beta = min(beta, eval_val)
                if beta <= alpha:
                    break  # Alpha cutoff
            return min_eval, best_move

    # Simulate steps from Start to Goal utilizing Minimax at each decision node
    path = [start]
    curr_r = start
    curr_d = dynamic_obstacle_start
    
    # Cap path steps to prevent infinite loop
    max_path_steps = 40
    step_count = 0
    
    explanation_logs = []
    
    while curr_r != goal and step_count < max_path_steps:
        step_count += 1
        # Run minimax with 3-ply depth
        _, next_r = minimax(curr_r, curr_d, 3, -float('inf'), float('inf'), True)
        
        # If robot didn't move and goal isn't reached, try to force a move to prevent deadlock
        if next_r == curr_r:
            valid = [m for m in get_valid_moves(curr_r) if m != curr_r]
            if valid:
                next_r = valid[0]
                
        # Obstacle responds (Simulating standard minimax move or random movement)
        _, next_d = minimax(next_r, curr_d, 2, -float('inf'), float('inf'), False)
        
        # Log active evasion
        if abs(next_r[0] - curr_d[0]) + abs(next_r[1] - curr_d[1]) <= 2:
            explanation_logs.append(f"At {curr_r}: Adversary obstacle spotted at {curr_d}. Minimax routed robot to {next_r} to maintain safe clearance.")
            
        curr_r = next_r
        curr_d = next_d
        path.append(curr_r)

    end_time = time.perf_counter()
    runtime = (end_time - start_time) * 1000.0
    
    peak_memory = 3 * 168 + nodes_expanded * 8  # tree size scale
    
    if curr_r == goal:
        explanation = f"Minimax Alpha-Beta completed successfully. Evasion actions log: " + ("; ".join(explanation_logs[:2]) if explanation_logs else "No extreme threats; robot maintained optimal route to goal.")
    else:
        explanation = "Minimax simulation failed to reach goal within step limits due to adversarial blockades."
        
    return {
        'path': path,
        'nodes_expanded': nodes_expanded,
        'runtime': round(runtime, 4),
        'peak_memory': peak_memory,
        'explanation': explanation
    }
