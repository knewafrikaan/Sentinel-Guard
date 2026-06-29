import React, { useState } from 'react';
import { TelemetryLog, Geofence, RegionalBulletin, SecurityAlert, User } from '../types';
import { Map, Pin, AlertTriangle, Shield, Battery, Radio, RefreshCw, ZoomIn, ZoomOut, Compass } from 'lucide-react';

interface MapContainerProps {
  telemetryLogs: TelemetryLog[];
  geofences: Geofence[];
  bulletins: RegionalBulletin[];
  securityAlerts: SecurityAlert[];
  users: User[];
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  onInjectLocation?: (lat: number, lng: number) => void;
}

export default function MapContainer({
  telemetryLogs,
  geofences,
  bulletins,
  securityAlerts,
  users,
  selectedUserId,
  onSelectUser,
  onInjectLocation
}: MapContainerProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Map geographic boundaries of Lagos and environments
  // Lagos Lat: 6.4 - 6.65, Lng: 3.25 - 3.55
  // Extended boundary (up to Ibadan): Lat: 6.4 - 7.5, Lng: 3.25 - 4.1
  const mapBounds = {
    minLat: 6.4,
    maxLat: 7.5,
    minLng: 3.25,
    maxLng: 4.1
  };

  const mapWidth = 800;
  const mapHeight = 550;

  // Convert GPS coordinates to SVG pixel coordinates
  const gpsToPixels = (lat: number, lng: number) => {
    // Normalize coordinates
    const latPct = (lat - mapBounds.minLat) / (mapBounds.maxLat - mapBounds.minLat);
    const lngPct = (lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng);

    // SVG coordinates (Y is inverted because in SVG 0,0 is top-left, but higher latitude is up)
    const x = lngPct * mapWidth;
    const y = (1 - latPct) * mapHeight;

    return { x, y };
  };

  // Convert SVG pixels back to GPS
  const pixelsToGps = (x: number, y: number) => {
    const lngPct = x / mapWidth;
    const latPct = 1 - (y / mapHeight);

    const lat = mapBounds.minLat + latPct * (mapBounds.maxLat - mapBounds.minLat);
    const lng = mapBounds.minLng + lngPct * (mapBounds.maxLng - mapBounds.minLng);

    return { lat, lng };
  };

  // Get latest telemetry for each user
  const getLatestTelemetry = (userId: string) => {
    const logs = telemetryLogs.filter(log => log.userId === userId);
    if (logs.length === 0) return null;
    return logs.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
  };

  // Drag handlers for tactical map pan/zoom simulation
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === 'circle' || (e.target as HTMLElement).tagName === 'button') return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = (e.clientX - rect.left - pan.x) / zoom;
    const clickY = (e.clientY - rect.top - pan.y) / zoom;
    
    // Check boundaries
    if (clickX >= 0 && clickX <= mapWidth && clickY >= 0 && clickY <= mapHeight) {
      const gps = pixelsToGps(clickX, clickY);
      if (onInjectLocation) {
        onInjectLocation(Number(gps.lat.toFixed(6)), Number(gps.lng.toFixed(6)));
      }
    }
  };

  // Color mapping based on network states
  const getNetworkColor = (state: string) => {
    switch (state) {
      case '5G': return 'text-emerald-400 border-emerald-500/30 bg-emerald-950/20';
      case '4G': return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20';
      case '3G': return 'text-amber-400 border-amber-500/30 bg-amber-950/20';
      case 'EDGE': return 'text-orange-400 border-orange-500/30 bg-orange-950/20';
      case 'OFFLINE': return 'text-rose-500 border-rose-500/30 bg-rose-950/20';
      case 'SMS_FALLBACK': return 'text-indigo-400 border-indigo-500/30 bg-indigo-950/20';
      default: return 'text-zinc-400 border-zinc-500/30 bg-zinc-950/20';
    }
  };

  return (
    <div id="tactical-map-container" className="relative w-full rounded-3xl border border-white/5 bg-[#0D0D11]/90 overflow-hidden select-none shadow-2xl animate-fade-in">
      {/* Top bar indicators */}
      <div className="flex items-center justify-between border-b border-white/5 bg-[#0F0F12]/80 px-5 py-4 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#F27D26] animate-spin-slow" />
          <span className="font-mono text-xs font-bold tracking-widest text-[#E0E0E0] uppercase">
            Sentinel Low-Latency Live Canvas
          </span>
          <div className="ml-2 flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 border border-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-mono text-[9px] text-emerald-400 font-bold uppercase tracking-wider">Edge-Resilient Active</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => { setZoom(prev => Math.min(prev + 0.25, 3)); }} 
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/5 bg-[#050506]/80 text-zinc-400 hover:border-[#F27D26]/40 hover:text-[#F27D26] cursor-pointer transition-all duration-250 active:scale-95"
            title="Zoom In"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button 
            onClick={() => { setZoom(prev => Math.max(prev - 0.25, 0.75)); }} 
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/5 bg-[#050506]/80 text-zinc-400 hover:border-[#F27D26]/40 hover:text-[#F27D26] cursor-pointer transition-all duration-250 active:scale-95"
            title="Zoom Out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button 
            onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} 
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/5 bg-[#050506]/80 text-zinc-400 hover:border-[#F27D26]/40 hover:text-[#F27D26] cursor-pointer transition-all duration-250 active:scale-95"
            title="Reset Map View"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main SVG Tactical Map Canvas */}
      <div 
        className="relative cursor-grab active:cursor-grabbing overflow-hidden h-[420px]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg
          id="tactical-svg-canvas"
          width="100%"
          height="100%"
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          className="bg-[#050506]"
          onClick={handleMapClick}
        >
          {/* Zoom/Pan viewport group */}
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            
            {/* 1. Tactical Grid Lines with subtle orange and white transparency */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(242, 125, 38, 0.05)" strokeWidth="0.5" />
              </pattern>
              <pattern id="fine-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255, 255, 255, 0.015)" strokeWidth="0.25" />
              </pattern>
            </defs>
            <rect width={mapWidth} height={mapHeight} fill="url(#fine-grid)" />
            <rect width={mapWidth} height={mapHeight} fill="url(#grid)" />

            {/* 2. Simulated Topography, Oceans, and Corridors */}
            {/* Lagos Lagoon Shape */}
            <path 
              d={`M ${mapWidth * 0.25} ${mapHeight * 0.85} 
                 Q ${mapWidth * 0.40} ${mapHeight * 0.70} ${mapWidth * 0.65} ${mapHeight * 0.72} 
                 Q ${mapWidth * 0.75} ${mapHeight * 0.82} ${mapWidth * 0.90} ${mapHeight * 0.80}
                 L ${mapWidth} ${mapHeight}
                 L ${mapWidth * 0.25} ${mapHeight}`}
              fill="#060814"
              stroke="#0f172a"
              strokeWidth="1.5"
              opacity="0.8"
            />
            {/* Atlantic Ocean */}
            <rect 
              x="0" 
              y={mapHeight * 0.92} 
              width={mapWidth} 
              height={mapHeight * 0.08} 
              fill="#030712" 
              stroke="#0b1329" 
              strokeWidth="1"
            />

            {/* 3. Tactical Routes & Highways (Lagos-Ibadan Highway Corridor) */}
            <g opacity="0.4">
              {/* Lagos-Ibadan Expressway */}
              <path 
                d={`M ${gpsToPixels(6.6018, 3.3515).x} ${gpsToPixels(6.6018, 3.3515).y} 
                   L ${gpsToPixels(6.9000, 3.5500).x} ${gpsToPixels(6.9000, 3.5500).y}
                   L ${gpsToPixels(7.3775, 3.9470).x} ${gpsToPixels(7.3775, 3.9470).y}`}
                fill="none" 
                stroke="#d97706" 
                strokeWidth="1.5" 
                strokeDasharray="4 4"
              />
              <text 
                x={gpsToPixels(6.9500, 3.5800).x} 
                y={gpsToPixels(6.9500, 3.5800).y} 
                fill="#d97706" 
                fontSize="8" 
                fontFamily="monospace"
              >
                LAGOS-IBADAN EXPRESSWAY (HIGH-RISK CORRIDOR)
              </text>

              {/* Third Mainland Bridge */}
              <path 
                d={`M ${gpsToPixels(6.5157, 3.3986).x} ${gpsToPixels(6.5157, 3.3986).y} 
                   Q ${gpsToPixels(6.4800, 3.4200).x} ${gpsToPixels(6.4800, 3.4200).y} 
                     ${gpsToPixels(6.4520, 3.4350).x} ${gpsToPixels(6.4520, 3.4350).y}`}
                fill="none" 
                stroke="#3b82f6" 
                strokeWidth="2"
              />
              <text 
                x={gpsToPixels(6.4750, 3.4300).x} 
                y={gpsToPixels(6.4750, 3.4300).y} 
                fill="#60a5fa" 
                fontSize="7" 
                fontFamily="monospace" 
                transform="rotate(30, 240, 480)"
              >
                THIRD MAINLAND BRIDGE
              </text>
            </g>

            {/* 4. Geographic Labels */}
            <g opacity="0.3" fill="#e4e4e7" fontSize="9" fontFamily="monospace">
              <text x={gpsToPixels(6.6018, 3.3515).x - 40} y={gpsToPixels(6.6018, 3.3515).y - 10}>IKEJA MAINLAND</text>
              <text x={gpsToPixels(6.5157, 3.3986).x - 30} y={gpsToPixels(6.5157, 3.3986).y - 10}>UNILAG AREA</text>
              <text x={gpsToPixels(6.4359, 3.4475).x - 40} y={gpsToPixels(6.4359, 3.4475).y - 10}>LEKKI PHASE 1</text>
              <text x={gpsToPixels(7.3775, 3.9470).x - 20} y={gpsToPixels(7.3775, 3.9470).y - 10}>IBADAN SECTOR</text>
            </g>

            {/* 5. Render Geofences (Safe Zones) */}
            {geofences.filter(geo => geo.isActive).map(geo => {
              const { x, y } = gpsToPixels(geo.centerLat, geo.centerLng);
              // Approximate scale for meters on the map representation (radius projection)
              const visualRadius = geo.radiusMeters * 0.04 * zoom;
              
              return (
                <g key={geo.id} opacity="0.65">
                  <circle
                    cx={x}
                    cy={y}
                    r={visualRadius}
                    fill="rgba(16, 185, 129, 0.05)"
                    stroke="#10b981"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={3}
                    fill="#10b981"
                  />
                  <text
                    x={x + 8}
                    y={y + 3}
                    fill="#10b981"
                    fontSize="7"
                    fontFamily="monospace"
                    className="font-semibold"
                  >
                    SAFE ZONE: {geo.name}
                  </text>
                </g>
              );
            })}

            {/* 6. Render Threat Bulletins (Active Red Corridor Warnings) */}
            {bulletins.map(bull => {
              const { x, y } = gpsToPixels(bull.lat, bull.lng);
              const visualRadius = bull.impactRadiusMeters * 0.04 * zoom;

              return (
                <g key={bull.id} className="cursor-help group">
                  <circle
                    cx={x}
                    cy={y}
                    r={visualRadius}
                    fill="rgba(239, 68, 68, 0.08)"
                    stroke="#ef4444"
                    strokeWidth="1.2"
                    strokeDasharray="4 2"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={5}
                    fill="#ef4444"
                    className="animate-pulse"
                  />
                  {/* Outer blinking ring for high-threat */}
                  {bull.threatLevel >= 4 && (
                    <circle
                      cx={x}
                      cy={y}
                      r={15}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="0.5"
                      opacity="0.8"
                      className="animate-ping"
                    />
                  )}
                  <text
                    x={x + 10}
                    y={y + 3}
                    fill="#f87171"
                    fontSize="7"
                    fontFamily="monospace"
                    className="font-bold uppercase tracking-wider bg-black"
                  >
                    ⚠️ [LVL {bull.threatLevel}] {bull.headline.substring(0, 32)}...
                  </text>
                </g>
              );
            })}

            {/* 7. Historical Breadcrumbs for Selected User (Last 24h movement trail) */}
            {selectedUserId && (() => {
              const userLogs = telemetryLogs
                .filter(log => log.userId === selectedUserId)
                .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

              if (userLogs.length < 2) return null;

              // Generate polyline points
              const pointsStr = userLogs
                .map(log => {
                  const p = gpsToPixels(log.latitude, log.longitude);
                  return `${p.x},${p.y}`;
                })
                .join(' ');

              return (
                <g opacity="0.6">
                  <polyline
                    points={pointsStr}
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  {userLogs.map((log, idx) => {
                    const p = gpsToPixels(log.latitude, log.longitude);
                    return (
                      <circle
                        key={log.id}
                        cx={p.x}
                        cy={p.y}
                        r={2.5}
                        fill="#c084fc"
                        title={`Recorded at ${new Date(log.recordedAt).toLocaleTimeString()}`}
                      />
                    );
                  })}
                </g>
              );
            })()}

            {/* 8. Live User Beacons & Active Alerts */}
            {users.map(u => {
              const telemetry = getLatestTelemetry(u.id);
              if (!telemetry) return null;

              const { x, y } = gpsToPixels(telemetry.latitude, telemetry.longitude);
              const isSelected = selectedUserId === u.id;
              
              // Check if there is an active alert for this user
              const activeAlert = securityAlerts.find(
                a => a.triggerUserId === u.id && a.status !== 'RESOLVED'
              );

              // Select color based on status: Red for Active Alert, Purple for Selected, Green/Blue otherwise
              let beaconColor = '#3b82f6'; // Blue for safe/normal
              if (activeAlert) {
                beaconColor = '#ef4444'; // Flashing Red for alert
              } else if (isSelected) {
                beaconColor = '#a855f7'; // Purple for selected
              }

              return (
                <g 
                  key={u.id} 
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectUser(u.id);
                  }}
                >
                  {/* Pulsing ring for Active Security Alert */}
                  {activeAlert && (
                    <circle
                      cx={x}
                      cy={y}
                      r={24}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                      className="animate-ping"
                      style={{ transformOrigin: `${x}px ${y}px` }}
                    />
                  )}

                  {/* Range accuracy ring */}
                  <circle
                    cx={x}
                    cy={y}
                    r={Math.max(10, telemetry.accuracyMeters * 0.25)}
                    fill={activeAlert ? 'rgba(239, 68, 68, 0.1)' : isSelected ? 'rgba(168, 85, 247, 0.08)' : 'rgba(59, 130, 246, 0.05)'}
                    stroke={beaconColor}
                    strokeWidth="0.5"
                    opacity="0.6"
                  />

                  {/* Pulsing core */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 5}
                    fill={beaconColor}
                    className={activeAlert ? "animate-pulse" : ""}
                  />

                  {/* User Label Tag */}
                  <g transform={`translate(${x + 10}, ${y - 12})`}>
                    {/* Background capsule */}
                    <rect
                      x="-4"
                      y="-8"
                      width={u.fullName.split(' ')[0].length * 6 + 45}
                      height="16"
                      rx="4"
                      fill="#09090b"
                      stroke={beaconColor}
                      strokeWidth={isSelected ? "1" : "0.5"}
                      opacity="0.95"
                    />
                    
                    {/* Text content */}
                    <text
                      x="2"
                      y="3"
                      fill="#fafafa"
                      fontSize="8"
                      fontFamily="monospace"
                      className="font-bold"
                    >
                      {u.fullName.split(' ')[0]}
                    </text>

                    {/* Battery percentage */}
                    <text
                      x={u.fullName.split(' ')[0].length * 6 + 18}
                      y="3"
                      fill={telemetry.batteryLevel < 30 ? "#ef4444" : "#a1a1aa"}
                      fontSize="7"
                      fontFamily="monospace"
                    >
                      {telemetry.batteryLevel}%
                    </text>
                  </g>
                </g>
              );
            })}

          </g>
        </svg>

        {/* Floating Controls Overlay */}
        <div className="absolute bottom-4 left-4 flex flex-col gap-2 rounded-2xl border border-white/5 bg-[#050506]/90 p-4 shadow-2xl backdrop-blur-md max-w-xs font-mono text-[10px] text-zinc-400">
          <div className="flex items-center gap-1.5 text-zinc-200 font-extrabold mb-1 border-b border-white/5 pb-2">
            <Compass className="h-3.5 w-3.5 text-[#F27D26]" />
            MAP LEGEND & ACTIONS
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]"></span>
            <span>Green Zones: Geofence Areas</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_6px_#ef4444]"></span>
            <span>Red Corridors: Threat Bulletins</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_6px_#3b82f6]"></span>
            <span>Blue Beacons: Tracked Agents</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-600 animate-ping shadow-[0_0_8px_#ef4444]"></span>
            <span>Flashing SOS: CRISIS MODE ACTIVE</span>
          </div>
          <div className="mt-2.5 text-[9px] text-zinc-500 leading-relaxed border-t border-white/5 pt-2">
            💡 <span className="text-zinc-300 font-semibold">Fast Injector:</span> Click anywhere on the grid above to lock simulator coordinates to that spot.
          </div>
        </div>
      </div>
    </div>
  );
}
