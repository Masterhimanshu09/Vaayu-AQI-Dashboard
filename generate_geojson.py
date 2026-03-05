import json

center_lon = 77.2090
center_lat = 28.6139
delta = 0.02 # Roughly 2km

features = []
ward_id = 40 # Starting from Ward 40 to include Ward 43

for i in range(4):
    for j in range(4):
        # Top Left corner of the grid cell
        lon1 = center_lon + (i - 2) * delta
        lat1 = center_lat + (j - 2) * delta
        
        # Bottom Right corner
        lon2 = lon1 + delta
        lat2 = lat1 + delta
        
        polygon = [
            [
                [lon1, lat1],
                [lon2, lat1],
                [lon2, lat2],
                [lon1, lat2],
                [lon1, lat1]
            ]
        ]
        
        feature = {
            "type": "Feature",
            "properties": {
                "ward_id": str(ward_id),
                "ward_name": f"Ward {ward_id}"
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": polygon
            }
        }
        features.append(feature)
        ward_id += 1

geojson = {
    "type": "FeatureCollection",
    "features": features
}

with open("c:/Users/Himanshu/Desktop/Hyper aqi/backend/delhi_wards.geojson", "w") as f:
    json.dump(geojson, f, indent=2)

print("Generated delhi_wards.geojson")
