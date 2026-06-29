import random

class FarmEnvironment:
    """
    Represents the farm grid environment with static and dynamic obstacles,
    soil moisture levels, pest presence, and robot path tracking.
    """
    def __init__(self, width=10, height=10):
        self.width = width
        self.height = height
        self.start = (0, 0)
        self.goal = (width - 1, height - 1)
        self.static_obstacles = {
            (2, 2), (2, 3), (2, 4),
            (5, 5), (6, 5), (7, 5),
            (4, 7), (4, 8)
        }
        self.dynamic_obstacle_start = (3, 6)
        self.reset()

    def reset(self):
        """Resets the environment state to initial conditions."""
        self.robot_pos = self.start
        self.dynamic_obstacle_pos = self.dynamic_obstacle_start
        
        # Initialize soil conditions (moisture 0-100%, seeded flag, pest 0-100%)
        # Using a fixed seed for reproducible but dynamic-looking environment
        state_random = random.Random(42)
        
        self.soil_moisture = []
        self.pest_detected = []
        self.seeded = []
        self.terrain_cost = []
        
        for y in range(self.height):
            moisture_row = []
            pest_row = []
            seeded_row = []
            cost_row = []
            for x in range(self.width):
                # Start and Goal are clean and well-kept
                if (x, y) == self.start or (x, y) == self.goal:
                    moisture_row.append(50)
                    pest_row.append(0)
                    seeded_row.append(True)
                    cost_row.append(1.0)
                else:
                    # Random soil moisture: 10% to 90%
                    moisture_row.append(state_random.randint(10, 90))
                    # Random pest detected level: 0% to 100%
                    pest_row.append(state_random.randint(0, 100))
                    # Not seeded yet
                    seeded_row.append(False)
                    # Terrain cost (UCS/A*): 1.0 (normal), 3.0 (muddy), 5.0 (heavy mud/obstacles buffer)
                    if (x, y) in self.static_obstacles:
                        cost_row.append(999.0)  # Impassable
                    elif state_random.random() < 0.25:
                        cost_row.append(3.0)  # Muddy terrain
                    else:
                        cost_row.append(1.0)  # Free path
            
            self.soil_moisture.append(moisture_row)
            self.pest_detected.append(pest_row)
            self.seeded.append(seeded_row)
            self.terrain_cost.append(cost_row)
            
    def get_grid_representation(self):
        """Returns a 2D list of symbols representing the current grid."""
        grid = [['0' for _ in range(self.width)] for _ in range(self.height)]
        
        # Place static obstacles
        for (ox, oy) in self.static_obstacles:
            if 0 <= ox < self.width and 0 <= oy < self.height:
                grid[oy][ox] = 'X'
                
        # Place start & goal
        sx, sy = self.start
        gx, gy = self.goal
        grid[sy][sx] = 'S'
        grid[gy][gx] = 'G'
        
        # Place dynamic obstacle
        dx, dy = self.dynamic_obstacle_pos
        if 0 <= dx < self.width and 0 <= dy < self.height:
            grid[dy][dx] = 'D'
            
        return grid

    def move_dynamic_obstacle(self):
        """Moves the dynamic obstacle randomly to an adjacent valid cell."""
        x, y = self.dynamic_obstacle_pos
        moves = [(0, 1), (0, -1), (1, 0), (-1, 0), (0, 0)]  # can stay or move
        random_moves = list(moves)
        random.shuffle(random_moves)
        
        for dx, dy in random_moves:
            nx, ny = x + dx, y + dy
            if 0 <= nx < self.width and 0 <= ny < self.height:
                # Do not step on start, goal, or static obstacles
                if (nx, ny) != self.start and (nx, ny) != self.goal and (nx, ny) not in self.static_obstacles:
                    self.dynamic_obstacle_pos = (nx, ny)
                    break

    def get_sensor_readings(self, pos):
        """Returns moisture, pest levels, and cost sensors for the robot at pos."""
        x, y = pos
        if 0 <= x < self.width and 0 <= y < self.height:
            return {
                'moisture': self.soil_moisture[y][x],
                'pest': self.pest_detected[y][x],
                'seeded': self.seeded[y][x],
                'cost': self.terrain_cost[y][x]
            }
        return {'moisture': 50, 'pest': 0, 'seeded': True, 'cost': 1.0}

    def perform_action(self, pos, action):
        """Performs a farming action (irrigate, seed, spray) at the given cell."""
        x, y = pos
        if 0 <= x < self.width and 0 <= y < self.height:
            if action == 'irrigate':
                self.soil_moisture[y][x] = max(80, self.soil_moisture[y][x] + 40)
            elif action == 'spray':
                self.pest_detected[y][x] = max(0, self.pest_detected[y][x] - 60)
            elif action == 'seed':
                self.seeded[y][x] = True
