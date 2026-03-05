import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import joblib
import random

def generate_synthetic_data(num_samples=2000):
    data = []
    # Pollutants: PM2.5, PM10, NO2, CO
    # Sources: "Normal", "Construction Dust", "Biomass Burning", "Traffic"
    for _ in range(num_samples):
        source = random.choice(["Normal", "Construction Dust", "Biomass Burning", "Traffic"])
        
        if source == "Normal":
            pm25 = random.uniform(20, 60)
            pm10 = random.uniform(30, 80)
            no2 = random.uniform(10, 40)
            co = random.uniform(0.5, 1.5)
        elif source == "Construction Dust":
            # PM10 dominance
            pm25 = random.uniform(50, 100)
            pm10 = random.uniform(200, 500)
            no2 = random.uniform(20, 50)
            co = random.uniform(0.5, 1.5)
        elif source == "Biomass Burning":
            # PM2.5 + CO dominance
            pm25 = random.uniform(150, 400)
            pm10 = random.uniform(150, 400)
            no2 = random.uniform(30, 60)
            co = random.uniform(3.0, 8.0)
        elif source == "Traffic":
            # NO2 + PM2.5 dominance
            pm25 = random.uniform(80, 200)
            pm10 = random.uniform(90, 220)
            no2 = random.uniform(80, 200)
            co = random.uniform(1.5, 4.0)
            
        data.append([pm25, pm10, no2, co, source])
        
    df = pd.DataFrame(data, columns=['pm25', 'pm10', 'no2', 'co', 'source'])
    return df

if __name__ == "__main__":
    print("Generating Synthetic Data...")
    df = generate_synthetic_data(5000)
    df.to_csv("c:/Users/Himanshu/Desktop/Hyper aqi/backend/synthetic_training_data.csv", index=False)
    
    print("Training Model...")
    X = df[['pm25', 'pm10', 'no2', 'co']]
    y = df['source']
    
    clf = RandomForestClassifier(n_estimators=50, random_state=42)
    clf.fit(X, y)
    
    # Save the model
    joblib.dump(clf, "c:/Users/Himanshu/Desktop/Hyper aqi/backend/model.pkl")
    print("Model saved to model.pkl")
