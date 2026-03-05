"use client";

import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { AlertTriangle, Info, MapPin, Activity, Flame } from 'lucide-react';

interface SidebarInsightsProps {
    viewMode: 'admin' | 'citizen';
    alerts: any[];
    liveData: any;
    selectedWard: string | null;
}

export default function SidebarInsights({ viewMode, alerts, liveData, selectedWard }: SidebarInsightsProps) {
    const [advisory, setAdvisory] = useState<any>(null);
    const endOfAlertsRef = useRef<HTMLDivElement>(null);

    // Auto-scroll when new alerts arrive in admin view
    useEffect(() => {
        if (viewMode === 'admin' && endOfAlertsRef.current) {
            endOfAlertsRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [alerts, viewMode]);

    useEffect(() => {
        if (viewMode === 'citizen' && selectedWard) {
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
            // Fetch health advisory based on selected ward
            axios.get(`${API_URL}/api/citizen/advisory/${selectedWard}`)
                .then(res => setAdvisory(res.data))
                .catch(err => console.error("Error fetching advisory:", err));
        }
    }, [selectedWard, viewMode]);

    const renderAdminView = () => (
        <>
            <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity size={20} color="#3b82f6" />
                    Active GRAP Anomalies
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--secondary)' }}>
                    Real-time AI detection parsing pollutant ratios for localized infractions.
                </p>
            </div>

            {alerts.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--secondary)' }}>
                    No anomalies detected yet. Monitoring ward sensors...
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {alerts.map((alert, i) => (
                        <div key={i} className={`glass-panel alert-card ${alert.aqi > 200 ? 'danger' : 'warning'}`}>
                            <div className="alert-header">
                                <div className="alert-title">
                                    {alert.aqi > 200 ? <AlertTriangle size={18} /> : <AlertTriangle size={18} />}
                                    Ward {alert.ward_id} - {alert.source}
                                </div>
                                <div className="alert-time">
                                    {new Date(alert.timestamp * 1000).toLocaleTimeString()}
                                </div>
                            </div>
                            <div className="alert-body">
                                <strong>AQI Spike Detected:</strong> {alert.aqi}
                            </div>
                            <div className="alert-action">
                                <strong>Dispatch Order (GenAI):</strong>
                                {alert.action}
                            </div>
                        </div>
                    ))}
                    <div ref={endOfAlertsRef} />
                </div>
            )
            }
        </>
    );

    const renderCitizenView = () => (
        <>
            <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1rem', background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.1) 0%, rgba(30, 41, 59, 0.8) 100%)' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Info size={20} color="#10b981" />
                    Health Advisory
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--secondary)' }}>
                    Click on any ward on the map to see local recommendations.
                </p>
            </div>

            {!selectedWard ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--secondary)' }}>
                    Please select a ward on the map to view local data.
                </div>
            ) : (
                <div className="glass-panel" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.2rem', fontWeight: 600, marginBottom: '1rem' }}>
                        <MapPin size={24} color="#3b82f6" />
                        Ward {selectedWard} Overview
                    </div>

                    {liveData && liveData[selectedWard] && (
                        <div className="metrics-grid">
                            <div className="metric-box">
                                <span className="metric-label">AQI (Real-Time)</span>
                                <span className="metric-value">{liveData[selectedWard].aqi}</span>
                            </div>
                            <div className="metric-box">
                                <span className="metric-label">PM2.5</span>
                                <span className="metric-value">{liveData[selectedWard].pm25} µg/m³</span>
                            </div>
                            <div className="metric-box">
                                <span className="metric-label">PM10</span>
                                <span className="metric-value">{liveData[selectedWard].pm10} µg/m³</span>
                            </div>
                            <div className="metric-box">
                                <span className="metric-label">NO2</span>
                                <span className="metric-value">{liveData[selectedWard].no2} ppb</span>
                            </div>
                        </div>
                    )}

                    {advisory && (
                        <div style={{
                            marginTop: '1.5rem',
                            padding: '1rem',
                            background: 'rgba(59, 130, 246, 0.05)',
                            borderRadius: '8px',
                            border: '1px solid rgba(59, 130, 246, 0.2)'
                        }}>
                            <strong style={{ color: '#60a5fa', display: 'block', marginBottom: '0.5rem' }}>Official Advisory:</strong>
                            <p style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{advisory.advisory}</p>
                        </div>
                    )}
                </div>
            )}
        </>
    );

    return (
        <div className="insights-panel">
            {viewMode === 'admin' ? renderAdminView() : renderCitizenView()}
        </div>
    );
}
