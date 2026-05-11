import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
import joblib
import os
from math import sin
from random import Random

def generate_training_data(num_samples=5000):
    rand = Random(42)
    data = []
    
    for _ in range(num_samples):
        cycles = rand.randint(50, 299)
        base_life = 320 + rand.randint(0, 119)
        rul = max(8, base_life - cycles + int((rand.random() - 0.5) * 60))
        
        # Operational parameters
        thrust = rand.randint(80, 100)
        ambient = rand.randint(-10, 45)
        wash_interval = rand.randint(30, 200)
        maintenance = rand.randint(0, 100)
        
        # Sensor data roughly correlated with RUL and parameters
        degrade_factor = (cycles / base_life) ** 1.4
        noise = lambda scale=1.0: (rand.random() - 0.5) * scale
        
        egt = 720 + degrade_factor * 90 + noise(5)
        vibration = 0.9 + degrade_factor * 1.4 + noise(0.12)
        oil_pressure = 62 - degrade_factor * 4 + noise(0.8)
        fuel_flow = 9300 + degrade_factor * 120 + noise(30)
        
        # Adjust target RUL based on operational factors to simulate the logic in main.py
        factor = 1 + (thrust - 90) * 0.012 + (ambient - 15) * 0.006 - (200 - wash_interval) * 0.0008 - (maintenance / 200)
        adjusted_rul = max(0, round(rul * (1 / max(0.55, factor))))
        
        data.append({
            'cycles': cycles,
            'thrust': thrust,
            'ambient': ambient,
            'washInterval': wash_interval,
            'maintenance': maintenance,
            'egt': egt,
            'vibration': vibration,
            'oilPressure': oil_pressure,
            'fuelFlow': fuel_flow,
            'target_rul': adjusted_rul
        })
        
    return pd.DataFrame(data)

if __name__ == "__main__":
    print("Generating training data...")
    df = generate_training_data()
    
    X = df.drop(columns=['target_rul'])
    y = df['target_rul']
    
    print("Training RandomForestRegressor...")
    model = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10)
    model.fit(X, y)
    
    # Save the model
    model_path = os.path.join(os.path.dirname(__file__), "rul_model.joblib")
    joblib.dump(model, model_path)
    print(f"Model saved to {model_path}")
