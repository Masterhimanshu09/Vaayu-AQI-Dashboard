import asyncio
import random
import time
from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import joblib
import pandas as pd
import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()

# Initialize GenAI
genai.configure(api_key=os.getenv("GEMINI_API_KEY", "mock_key"))

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the ML model
try:
    model = joblib.load("model.pkl")
except Exception as e:
    model = None
    print(f"Error loading model: {e}")

# State mapping
wards_data = {}
alerts_history = []
START_TIME = time.time()

# Mock setup for wards 40 to 55
WARDS = [str(i) for i in range(40, 56)]

def calculate_aqi(pm25, pm10):
    # Simplified AQI calculation based on PM2.5 and PM10
    return int(max(pm25 * 1.5, pm10 * 0.8))

async def simulate_iot_data():
    global wards_data
    while True:
        elapsed_minutes = (time.time() - START_TIME) / 60.0
        
        new_data = {}
        for ward in WARDS:
            # Baseline Normal
            pm25 = random.uniform(20, 60)
            pm10 = random.uniform(30, 80)
            no2 = random.uniform(10, 40)
            co = random.uniform(0.5, 1.5)
            
            # Inject anomalies for the demo at minute ~1 or 2
            # We'll just set it to trigger roughly after 30 seconds for easier demoing
            if elapsed_minutes > 0.5 and ward == "43":
                # Simulated Construction Site Spike
                pm10 = random.uniform(200, 500)
                pm25 = random.uniform(50, 100)
            
            if elapsed_minutes > 1.0 and ward == "50":
                # Biomass burning
                pm25 = random.uniform(150, 400)
                pm10 = random.uniform(150, 400)
                co = random.uniform(3.0, 8.0)
                
            aqi = calculate_aqi(pm25, pm10)
            
            new_data[ward] = {
                "ward_id": ward,
                "pm25": round(pm25, 2),
                "pm10": round(pm10, 2),
                "no2": round(no2, 2),
                "co": round(co, 2),
                "aqi": aqi
            }
        
        wards_data = new_data
        
        # Check anomalies in the background
        check_anomalies(new_data)
        
        await asyncio.sleep(5)  # Update every 5 seconds

def generate_dispatch_order(trigger_source, ward_id, aqi):
    # Skip actual API call if mock key to avoid crashes during testing without key
    if os.getenv("GEMINI_API_KEY") == "mock_key" or not os.getenv("GEMINI_API_KEY"):
         return f"Dispatch inspection team to Ward {ward_id} immediately to halt {trigger_source} activities. Ensure compliance with GRAP guidelines due to AQI {aqi}."
         
    prompt = f"You are an MCD Administrator. Based on this GRAP trigger: {trigger_source} detected in Ward {ward_id} with AQI {aqi}, draft a 2-sentence dispatch order."
    
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print("Gemini API Error:", e)
        return "Automatically halt construction and deploy anti-smog guns to affected ward."

def check_anomalies(data):
    if not model: return
    
    for ward, metrics in data.items():
        if metrics["aqi"] > 150:
            # Create a DataFrame with correctly ordered columns
            df = pd.DataFrame([{
                'pm25': metrics['pm25'], 
                'pm10': metrics['pm10'], 
                'no2': metrics['no2'], 
                'co': metrics['co']
            }])
            
            prediction = model.predict(df)[0]
            
            if prediction != "Normal":
                # Check if we already have a recent alert for this ward to prevent spam
                recent = next((a for a in alerts_history if a["ward_id"] == ward and a["source"] == prediction), None)
                if not recent:
                    action = generate_dispatch_order(prediction, ward, metrics["aqi"])
                    alerts_history.insert(0, {
                        "ward_id": ward,
                        "source": prediction,
                        "aqi": metrics["aqi"],
                        "timestamp": time.time(),
                        "action": action
                    })

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulate_iot_data())

@app.get("/api/wards/live")
def get_live_data():
    return {"status": "success", "data": wards_data}

@app.get("/api/wards/alerts")
def get_alerts():
    return {"status": "success", "alerts": alerts_history[:10]} # return last 10

@app.get("/api/citizen/advisory/{ward_id}")
def get_advisory(ward_id: str):
    data = wards_data.get(ward_id)
    if not data:
        return {"status": "error", "message": "Ward not found"}
        
    aqi = data["aqi"]
    if aqi < 50:
        message = "Air quality is good. Enjoy outdoor activities."
    elif aqi < 150:
        message = "Moderate air quality. Sensitive individuals should consider limiting prolonged outdoor exertion."
    elif aqi < 250:
        message = "Poor air quality. Avoid outdoor activities if you have respiratory issues."
    else:
        message = f"Hazardous air quality (AQI {aqi}). Avoid outdoor exercise today due to high localized pollution."
        
    return {"ward_id": ward_id, "aqi": aqi, "advisory": message}
