"use client";

import { useEffect, useState } from 'react';
import axios from 'axios';
import MapComponent from '@/components/MapComponent';
import SidebarInsights from '@/components/SidebarInsights';
import { Activity } from 'lucide-react';

export default function Home() {
  const [viewMode, setViewMode] = useState<'admin' | 'citizen'>('admin');
  const [liveData, setLiveData] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [geoJsonData, setGeoJsonData] = useState<any>(null);
  const [selectedWard, setSelectedWard] = useState<string | null>(null);

  // Fetch initial GeoJSON
  useEffect(() => {
    fetch('/delhi_wards.geojson')
      .then(res => res.json())
      .then(data => setGeoJsonData(data))
      .catch(err => console.error("Error loading geojson", err));
  }, []);

  // Poll for live data and alerts
  useEffect(() => {
    const fetchData = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const [liveRes, alertsRes] = await Promise.all([
          axios.get(`${API_URL}/api/wards/live`),
          axios.get(`${API_URL}/api/wards/alerts`)
        ]);

        if (liveRes.data.status === 'success') {
          setLiveData(liveRes.data.data);
        }
        if (alertsRes.data.status === 'success') {
          setAlerts(alertsRes.data.alerts);
        }
      } catch (err) {
        console.error("Error fetching data", err);
      }
    };

    fetchData(); // Initial fetch
    const interval = setInterval(fetchData, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const toggleView = () => {
    setViewMode(prev => prev === 'admin' ? 'citizen' : 'admin');
  };

  const handleWardClick = (wardId: string) => {
    setSelectedWard(wardId);
  };

  return (
    <div className="app-container">
      <header className="header glass-panel" style={{ margin: '1rem', borderRadius: '16px' }}>
        <div className="brand">
          <Activity size={28} />
          Vaayu
        </div>

        <div className="toggle-container">
          <span
            className={`toggle-label ${viewMode === 'citizen' ? 'active' : ''}`}
            onClick={() => setViewMode('citizen')}
          >
            Citizen View
          </span>
          <label className="switch">
            <input
              type="checkbox"
              checked={viewMode === 'admin'}
              onChange={toggleView}
            />
            <span className="slider"></span>
          </label>
          <span
            className={`toggle-label ${viewMode === 'admin' ? 'active' : ''}`}
            onClick={() => setViewMode('admin')}
          >
            MCD Admin Center
          </span>
        </div>
      </header>

      <main className="main-content">
        <MapComponent
          geoJsonData={geoJsonData}
          liveData={liveData}
          onWardClick={handleWardClick}
        />

        <SidebarInsights
          viewMode={viewMode}
          alerts={alerts}
          liveData={liveData}
          selectedWard={selectedWard}
        />
      </main>
    </div>
  );
}
