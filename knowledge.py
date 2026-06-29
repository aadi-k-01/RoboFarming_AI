class FarmingKnowledgeBase:
    """
    Implements the Knowledge Representation layer:
    1. A graph-based dictionary representing map entities and relations.
    2. A rule-based logical inference system (e.g., IF obstacle -> Turn Right, IF free -> Move Forward).
    """
    def __init__(self, start_pos=(0, 0), goal_pos=(9, 9), static_obstacles=None):
        if static_obstacles is None:
            static_obstacles = []
            
        # Graph-based dictionary showing relations between farming entity classes
        self.graph = {
            "entities": ["Robot", "Obstacle", "DynamicObstacle", "Goal", "FarmingCell"],
            "relations": {
                "Robot": [
                    {"relation": "has_role", "target": "Autonomous Planner"},
                    {"relation": "seeks", "target": "Goal"}
                ],
                "Obstacle": [
                    {"relation": "is_a", "target": "Impassable Hazard"},
                    {"relation": "triggers", "target": "Evasion Protocol"}
                ],
                "DynamicObstacle": [
                    {"relation": "is_a", "target": "Moving Hazard"},
                    {"relation": "triggers", "target": "Evasion Protocol"}
                ],
                "Goal": [
                    {"relation": "represents", "target": "Target Destination"},
                    {"relation": "requires", "target": "Farming Task Completion"}
                ]
            },
            "spatial_map": {
                "Robot": start_pos,
                "Goal": goal_pos,
                "Obstacles": list(static_obstacles)
            }
        }
        
    def update_robot_position(self, pos):
        """Updates the robot's current position in the knowledge graph."""
        self.graph["spatial_map"]["Robot"] = pos

    def evaluate_rules(self, current_pos, current_direction, grid):
        """
        Rule-based motion controller:
        IF obstacle ahead -> Turn Right
        IF free path ahead -> Move Forward
        
        Directions:
          'N': (0, -1) [Up]
          'E': (1, 0)  [Right]
          'S': (0, 1)  [Down]
          'W': (-1, 0) [Left]
        """
        dir_vectors = {
            'N': (0, -1),
            'E': (1, 0),
            'S': (0, 1),
            'W': (-1, 0)
        }
        
        # Turn Right mapping
        clockwise_turns = {
            'N': 'E',
            'E': 'S',
            'S': 'W',
            'W': 'N'
        }
        
        dx, dy = dir_vectors[current_direction]
        x, y = current_pos
        nx, ny = x + dx, y + dy
        
        height = len(grid)
        width = len(grid[0]) if height > 0 else 0
        
        # Check if ahead is blocked (out of bounds or obstacle 'X' or 'D')
        is_blocked = False
        if not (0 <= nx < width and 0 <= ny < height):
            is_blocked = True
        elif grid[ny][nx] in ['X', 'D']:
            is_blocked = True
            
        if is_blocked:
            next_direction = clockwise_turns[current_direction]
            explanation = f"Rule Triggered: IF obstacle ahead at ({nx}, {ny}) -> Turn Right from {current_direction} to {next_direction}."
            return {
                'action': 'turn_right',
                'direction': next_direction,
                'explanation': explanation,
                'target_pos': current_pos
            }
        else:
            explanation = f"Rule Triggered: IF free path ahead at ({nx}, {ny}) -> Move Forward in direction {current_direction}."
            return {
                'action': 'move_forward',
                'direction': current_direction,
                'explanation': explanation,
                'target_pos': (nx, ny)
            }
