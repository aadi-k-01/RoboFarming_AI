class FarmingReportTracker:
    """
    Tracks and accounts for resource consumption and task execution of the robot:
    - Task counts: Seeding, Irrigating, Spraying
    - Resource usage: Water (L), Energy (Wh), Pesticides (ml), Time (minutes), Seeds (units)
    - Path and Collisions
    """
    def __init__(self):
        self.reset()
        
    def reset(self):
        self.steps_taken = 0
        self.irrigate_count = 0
        self.spray_count = 0
        self.seed_count = 0
        
        # Resource values
        self.water_used = 0.0      # in Liters
        self.energy_used = 0.0     # in Watt-hours (Wh)
        self.pesticide_used = 0.0  # in milliliters (ml)
        self.seeds_used = 0        # count
        self.time_spent = 0        # in minutes
        
        self.collisions = 0
        self.log = []

    def record_movement(self, from_pos, to_pos, terrain_cost):
        """Records energy and time spent moving from one cell to another."""
        self.steps_taken += 1
        
        # Moving costs energy based on terrain type
        # normal terrain (cost 1) = 10 Wh
        # muddy terrain (cost 3) = 25 Wh
        move_energy = 10.0 * terrain_cost
        self.energy_used += move_energy
        
        # Moving takes 1 minute
        self.time_spent += 1
        
        self.log.append({
            'step': self.steps_taken,
            'type': 'Move',
            'details': f"Moved from {from_pos} to {to_pos} (Terrain Cost: {terrain_cost:.1f})",
            'resources': f"Energy +{move_energy:.1f}Wh, Time +1m"
        })

    def record_collision(self, pos):
        """Records a collision or proximity encounter with the dynamic obstacle."""
        self.collisions += 1
        # Evasion/collision recovery cost: 20 Wh, 3 minutes delayed
        self.energy_used += 20.0
        self.time_spent += 3
        
        self.log.append({
            'step': self.steps_taken,
            'type': 'Collision Avoidance',
            'details': f"Proximity warning/recovery with Dynamic Obstacle at {pos}",
            'resources': "Energy +20.0Wh, Time +3m"
        })

    def record_action(self, pos, action):
        """Records resource expenditure when executing farming tasks."""
        if action == 'irrigate':
            self.irrigate_count += 1
            water = 5.0     # 5 Liters per irrigation
            energy = 15.0   # 15 Wh to pump water
            time = 2        # 2 minutes
            
            self.water_used += water
            self.energy_used += energy
            self.time_spent += time
            
            self.log.append({
                'step': self.steps_taken,
                'type': 'Irrigation',
                'details': f"Applied water to dry soil at {pos}",
                'resources': f"Water +{water:.1f}L, Energy +{energy:.1f}Wh, Time +{time}m"
            })
            
        elif action == 'spray':
            self.spray_count += 1
            pest_spray = 50.0  # 50 ml pesticide per spray
            energy = 12.0      # 12 Wh to atomize spray
            time = 2           # 2 minutes
            
            self.pesticide_used += pest_spray
            self.energy_used += energy
            self.time_spent += time
            
            self.log.append({
                'step': self.steps_taken,
                'type': 'Pesticide Spray',
                'details': f"Sprayed high-pest zone at {pos}",
                'resources': f"Pesticide +{pest_spray:.1f}ml, Energy +{energy:.1f}Wh, Time +{time}m"
            })
            
        elif action == 'seed':
            self.seed_count += 1
            seeds = 1       # 1 seed unit
            energy = 8.0    # 8 Wh to plant seed
            time = 1        # 1 minute
            
            self.seeds_used += seeds
            self.energy_used += energy
            self.time_spent += time
            
            self.log.append({
                'step': self.steps_taken,
                'type': 'Seeding',
                'details': f"Planted seed in furrow at {pos}",
                'resources': f"Seeds +{seeds}unit, Energy +{energy:.1f}Wh, Time +{time}m"
            })

    def get_summary(self):
        """Returns JSON-formatted reports of task and resource parameters."""
        return {
            'tasks': {
                'irrigations': self.irrigate_count,
                'sprays': self.spray_count,
                'seeds': self.seed_count,
                'total_actions': self.irrigate_count + self.spray_count + self.seed_count
            },
            'resources': {
                'water_L': round(self.water_used, 1),
                'energy_Wh': round(self.energy_used, 1),
                'pesticide_ml': round(self.pesticide_used, 1),
                'seeds_units': self.seeds_used,
                'time_minutes': self.time_spent,
                'steps': self.steps_taken,
                'collisions': self.collisions
            },
            'utility_score': round(
                (self.seed_count * 50 + self.irrigate_count * 30 + self.spray_count * 40)
                - (self.water_used * 2 + self.energy_used * 0.1 + self.time_spent * 0.5 + self.collisions * 100), 
                2
            ),
            'log': self.log
        }
