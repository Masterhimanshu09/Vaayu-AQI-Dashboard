"use client";

import { useRef, useMemo } from 'react';
import Map, { Source, Layer, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapComponentProps {
    geoJsonData: any;
    liveData: any;
    onWardClick: (wardId: string) => void;
}

export default function MapComponent({ geoJsonData, liveData, onWardClick }: MapComponentProps) {
    const mapRef = useRef<MapRef>(null);

    // Merge the live AQI data into the GeoJSON properties
    const dynamicGeoJson = useMemo(() => {
        if (!geoJsonData || !liveData) return geoJsonData;

        // Create new object to avoid mutating state
        const newGeoJson = JSON.parse(JSON.stringify(geoJsonData));

        newGeoJson.features.forEach((feature: any) => {
            const wardId = feature.properties.ward_id;
            const wardInfo = liveData[wardId];
            if (wardInfo) {
                feature.properties.aqi = wardInfo.aqi;
                feature.properties.pm25 = wardInfo.pm25;
                feature.properties.pm10 = wardInfo.pm10;
                feature.properties.source = wardInfo.source || 'Normal';
            } else {
                feature.properties.aqi = 0; // default
            }
        });

        return newGeoJson;
    }, [geoJsonData, liveData]);

    // Mapbox data-driven styling for the colors
    const dataLayer = {
        id: 'wards-layer',
        type: 'fill',
        paint: {
            'fill-color': [
                'interpolate',
                ['linear'],
                ['get', 'aqi'],
                0, '#3b82f6',     // Good - Blue/Greenish
                50, '#10b981',    // Moderate - Green
                100, '#f59e0b',   // Unhealthy for Sensitive Groups - Yellow
                150, '#ef4444',   // Unhealthy - Red
                200, '#b91c1c',   // Very Unhealthy - Dark Red
                300, '#7f1d1d'    // Hazardous - Deep Red
            ],
            'fill-opacity': 0.7
        }
    };

    const borderLayer = {
        id: 'wards-border',
        type: 'line',
        paint: {
            'line-color': 'rgba(255, 255, 255, 0.5)',
            'line-width': 1
        }
    };

    const onClick = (event: any) => {
        const feature = event.features && event.features[0];
        if (feature) {
            onWardClick(feature.properties.ward_id);
        }
    };

    // Free OpenStreetMap vector tiles style
    const mapStyle = {
        version: 8,
        sources: {
            osm: {
                type: 'raster',
                tiles: ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'],
                tileSize: 256,
                attribution: '&copy; OpenStreetMap Contributors',
            }
        },
        layers: [
            {
                id: 'osm',
                type: 'raster',
                source: 'osm',
            }
        ]
    };

    return (
        <div className="map-container glass-panel">
            <Map
                ref={mapRef}
                initialViewState={{
                    longitude: 77.2090,
                    latitude: 28.6139,
                    zoom: 11
                }}
                mapStyle={mapStyle as any}
                interactiveLayerIds={['wards-layer']}
                onClick={onClick}
                cursor="pointer"
            >
                {dynamicGeoJson && (
                    <Source type="geojson" data={dynamicGeoJson}>
                        {/* @ts-ignore */}
                        <Layer {...dataLayer} />
                        {/* @ts-ignore */}
                        <Layer {...borderLayer} />
                    </Source>
                )}
            </Map>

            {/* Map Legend */}
            <div className="glass-panel map-legend">
                <div className="legend-title">AQI Index</div>
                <div className="legend-scale">
                    <div className="scale-segment" style={{ backgroundColor: '#3b82f6' }}></div>
                    <div className="scale-segment" style={{ backgroundColor: '#10b981' }}></div>
                    <div className="scale-segment" style={{ backgroundColor: '#f59e0b' }}></div>
                    <div className="scale-segment" style={{ backgroundColor: '#ef4444' }}></div>
                    <div className="scale-segment" style={{ backgroundColor: '#b91c1c' }}></div>
                    <div className="scale-segment" style={{ backgroundColor: '#7f1d1d' }}></div>
                </div>
                <div className="legend-labels">
                    <span>0</span>
                    <span>50</span>
                    <span>100</span>
                    <span>150</span>
                    <span>200</span>
                    <span>300+</span>
                </div>
            </div>
        </div>
    );
}
