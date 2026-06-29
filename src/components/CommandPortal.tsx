import React, { useState } from 'react';
import { User, Geofence, RegionalBulletin, SecurityAlert, TelemetryLog, Organization } from '../types';
import { 
  Shield, 
  Battery, 
  Radio, 
  AlertTriangle, 
  Plus, 
  X, 
  Check, 
  MessageSquare, 
  MapPin, 
  Briefcase, 
  Bell, 
  User as UserIcon,
  HelpCircle,
  TrendingUp
} from 'lucide-react';

interface CommandPortalProps {
  users: User[];
  organizations: Organization[];
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  geofences: Geofence[];
  bulletins: RegionalBulletin[];
  securityAlerts: SecurityAlert[];
  telemetryLogs: TelemetryLog[];
  onAddGeofence: (payload: any) => Promise<any>;
  onAddBulletin: (payload: any) => Promise<any>;
  onResolveAlert: (alertId: string, resolvedBy: string, status?: string) => Promise<any>;
  onSendBroadcast: (message: string) => Promise<any>;
  onInjectLocation?: (lat: number, lng: number) => void;
}

export default function CommandPortal({
  users,
  organizations,
  selectedUserId,
  onSelectUser,
  geofences,
  bulletins,
  securityAlerts,
  telemetryLogs,
  onAddGeofence,
  onAddBulletin,
  onResolveAlert,
  onSendBroadcast,
  onInjectLocation
}: CommandPortalProps) {
  // Tabs within command portal sidebar/bottom
  const [activeSubTab, setActiveSubTab] = useState<'beacons' | 'geofences' | 'bulletins' | 'broadcast'>('beacons');

  // Input states for creating items
  const [newGeoName, setNewGeoName] = useState('');
  const [newGeoLat, setNewGeoLat] = useState('6.4359');
  const [newGeoLng, setNewGeoLng] = useState('3.4475');
  const [newGeoRadius, setNewGeoRadius] = useState('1000');

  const [newBullHeadline, setNewBullHeadline] = useState('');
  const [newBullThreat, setNewBullThreat] = useState('4');
  const [newBullLat, setNewBullLat] = useState('6.5932');
  const [newBullLng, setNewBullLng] = useState('3.3765');
  const [newBullRadius, setNewBullRadius] = useState('1500');

  const [broadcastMsg, setBroadcastMsg] = useState('');

  // Get active alerts (unresolved)
  const activeAlerts = securityAlerts.filter(a => a.status === 'ACTIVE' || a.status === 'ESCALATED_TO_GSM');

  const getLatestTelemetry = (userId: string) => {
    const logs = telemetryLogs.filter(log => log.userId === userId);
    if (logs.length === 0) return null;
    return logs.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
  };

  const handleCreateGeofence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGeoName || !newGeoLat || !newGeoLng || !newGeoRadius) return;
    await onAddGeofence({
      orgId: "org-1", // mock organization ID
      name: newGeoName,
      centerLat: Number(newGeoLat),
      centerLng: Number(newGeoLng),
      radiusMeters: Number(newGeoRadius)
    });
    setNewGeoName('');
    alert("✓ Geofence created successfully and broadcasted to simulated devices!");
  };

  const handleCreateBulletin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBullHeadline || !newBullLat || !newBullLng || !newBullRadius) return;
    await onAddBulletin({
      headline: newBullHeadline,
      threatLevel: Number(newBullThreat),
      lat: Number(newBullLat),
      lng: Number(newBullLng),
      impactRadiusMeters: Number(newBullRadius)
    });
    setNewBullHeadline('');
    alert("✓ Emergency threat bulletin broadcasted and tactical warning ranges recalculated!");
  };

  const handleSendMassBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMsg) return;
    await onSendBroadcast(broadcastMsg);
    setBroadcastMsg('');
    alert("🚨 SIREN BROADCAST DISPATCHED: Alerting all connected student and field agents instantly!");
  };

  // Color mappings for network states
  const getNetworkBadge = (state: string) => {
    switch (state) {
      case '5G': return 'bg-emerald-950/40 border border-emerald-500/20 text-emerald-400';
      case '4G': return 'bg-cyan-950/40 border border-cyan-500/20 text-cyan-400';
      case '3G': return 'bg-amber-950/40 border border-amber-500/20 text-amber-400';
      case 'EDGE': return 'bg-orange-950/40 border border-orange-500/20 text-orange-400';
      case 'OFFLINE': return 'bg-rose-950/40 border border-rose-500/20 text-rose-400 font-bold';
      case 'SMS_FALLBACK': return 'bg-indigo-950/40 border border-indigo-500/20 text-indigo-400 font-bold';
      default: return 'bg-zinc-950/40 border border-zinc-500/20 text-zinc-400';
    }
  };

  return (
    <div id="tactical-command-portal" className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-[#0D0D11]/90 p-6 rounded-3xl border border-white/5 shadow-2xl">
      
      {/* LEFT COLUMN: ACTIVE THREAT ALERTS & ACTIVE SENSORS (7 COLS) */}
      <div className="md:col-span-7 flex flex-col gap-5">
        
        {/* Dynamic Warning Alert Overlay */}
        {activeAlerts.length > 0 ? (
          <div className="bg-rose-950/20 border border-rose-500/20 rounded-2xl p-5 relative overflow-hidden shadow-lg animate-pulse">
            {/* Soft top border line instead of bright raw red banner */}
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500/60"></div>
            
            <div className="flex items-start gap-3">
              <div className="bg-rose-900/20 p-2.5 rounded-xl text-rose-400 border border-rose-500/30">
                <AlertTriangle className="h-6 w-6 animate-bounce" />
              </div>
              <div className="flex-1 font-mono">
                <span className="text-[10px] text-rose-400 font-bold uppercase tracking-widest block font-display">HIGH-ALERT PROTOCOL ENGAGED</span>
                <span className="text-base font-bold text-white block mt-1">
                  {activeAlerts.length} Active Security Incident{activeAlerts.length > 1 ? 's' : ''} Triggered!
                </span>
                
                {/* Incidents lists */}
                <div className="flex flex-col gap-3 mt-3">
                  {activeAlerts.map(alert => (
                    <div key={alert.id} className="bg-black/30 border border-rose-900/30 p-3.5 rounded-xl flex items-center justify-between text-xs animate-fade-in">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-red-400 font-extrabold font-display uppercase tracking-wider">{alert.alertType.replace('_', ' ')}</span>
                          <span className="text-[9px] text-zinc-550 font-mono">
                            {new Date(alert.triggeredAt).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="text-zinc-200 font-bold mt-1 text-xs">Agent: {alert.triggerUserName}</div>
                        {alert.incidentLat && (
                          <div className="text-[10px] text-zinc-500 mt-1 font-mono">
                            Coordinates: {alert.incidentLat.toFixed(5)}, {alert.incidentLng?.toFixed(5)}
                          </div>
                        )}
                        {alert.ambientAudioUrl && (
                          <div className="mt-2 flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping"></span>
                            <span className="text-[9px] text-red-400/90 font-semibold italic">Ambient mic streaming audio to control node...</span>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => onResolveAlert(alert.id, "user-1", "RESOLVED")}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold text-[10px] uppercase flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Resolve
                        </button>
                        <button
                          onClick={() => onResolveAlert(alert.id, "user-1", "FALSE_ALARM")}
                          className="px-2.5 py-1.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-[10px] uppercase font-bold cursor-pointer transition-all active:scale-95 border border-white/5"
                        >
                          False Alarm
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#050506]/40 border border-white/5 rounded-2xl p-5 text-center flex flex-col items-center justify-center min-h-[140px]">
            <Shield className="h-9 w-9 text-emerald-500/80 mb-2 animate-pulse" />
            <h3 className="font-display font-bold text-sm text-zinc-300">All Security Nodes Monitored & Secure</h3>
            <p className="text-[10px] font-mono text-zinc-550 uppercase mt-1">0 active crisis alarms reported</p>
          </div>
        )}

        {/* Live Beacons status directory */}
        <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex-1 flex flex-col shadow-inner animate-fade-in">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-[#F27D26]" />
              <span className="font-extrabold text-xs uppercase tracking-widest text-zinc-200 font-display">TACTICAL BEACONS STATUS</span>
            </div>
            <span className="text-[9px] font-mono text-zinc-550 uppercase font-bold">{users.length} tracked nodes</span>
          </div>

          <div className="flex flex-col gap-2.5 overflow-y-auto max-h-[280px]">
            {users.map(u => {
              const tel = getLatestTelemetry(u.id);
              const isSelected = selectedUserId === u.id;
              const hasAlert = securityAlerts.some(a => a.triggerUserId === u.id && a.status !== 'RESOLVED');

              return (
                <div
                  key={u.id}
                  onClick={() => onSelectUser(u.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    hasAlert
                      ? 'bg-rose-950/20 border-rose-800/60 hover:bg-rose-950/30'
                      : isSelected
                      ? 'bg-zinc-900/65 border-[#F27D26]/40 shadow-[0_0_10px_rgba(242,125,38,0.05)] text-zinc-100'
                      : 'bg-[#050506] border-white/5 hover:bg-[#0F0F12]/80 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="bg-[#0F0F12] p-2 rounded-lg border border-white/5">
                        <UserIcon className={`h-3.5 w-3.5 ${hasAlert ? 'text-red-400' : 'text-[#F27D26]'}`} />
                      </div>
                      <div>
                        <span className="font-bold text-zinc-200 block text-xs">{u.fullName}</span>
                        <span className="text-[9px] text-zinc-500 font-mono tracking-wider">{u.phoneNumber}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Network badge */}
                      <span className={`px-2 py-0.5 rounded font-mono text-[9px] uppercase font-bold ${getNetworkBadge(tel?.networkState || 'OFFLINE')}`}>
                        {tel?.networkState || 'OFFLINE'}
                      </span>
                    </div>
                  </div>

                  {tel ? (
                    <div className="grid grid-cols-3 gap-2 border-t border-white/5 pt-2 mt-1.5 font-mono text-[10px] text-zinc-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-zinc-500" />
                        <span className="truncate">{tel.latitude.toFixed(4)}, {tel.longitude.toFixed(4)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Battery className={`h-3 w-3 ${tel.batteryLevel < 35 ? 'text-rose-500' : 'text-zinc-500'}`} />
                        <span>Battery: {tel.batteryLevel}%</span>
                      </div>
                      <div className="text-right text-[9px] text-zinc-500 uppercase font-semibold">
                        Sync: {new Date(tel.recordedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[9px] text-zinc-500 italic mt-1 font-mono">
                      Telemetry signal pending initial synchronization loop
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* RIGHT COLUMN: ACTIONS - GEOFENCES, THREAT CORRIDORS, BROADCAST (5 COLS) */}
      <div className="md:col-span-5 flex flex-col gap-4 font-mono">
        
        {/* Navigation Tabs for Actions */}
        <div className="flex border border-white/5 bg-[#050506]/90 p-1 rounded-2xl">
          {(['beacons', 'geofences', 'bulletins', 'broadcast'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`flex-1 py-2 text-[9px] font-black uppercase rounded-xl tracking-wider cursor-pointer transition-all ${
                activeSubTab === tab 
                  ? 'bg-zinc-900/90 text-[#F27D26] border border-white/5 shadow-[0_4px_12px_rgba(242,125,38,0.08)]' 
                  : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/5'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* TAB 1: GEOFENCE MANAGER */}
        {activeSubTab === 'geofences' && (
          <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-3 shadow-inner">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Dynamic Safe Zones</span>
              <span className="text-[9px] text-zinc-550 uppercase font-bold">{geofences.length} active</span>
            </div>

            {/* List of active geofences */}
            <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto">
              {geofences.map(geo => (
                <div key={geo.id} className="bg-[#050506]/60 border border-white/5 rounded-xl p-3 text-[10px] flex items-center justify-between">
                  <div>
                    <span className="text-zinc-200 font-bold block">{geo.name}</span>
                    <span className="text-zinc-550 font-mono text-[9px] mt-0.5 block">
                      Radius: {geo.radiusMeters}m • Center: {geo.centerLat.toFixed(4)}, {geo.centerLng.toFixed(4)}
                    </span>
                  </div>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]" title="Active"></span>
                </div>
              ))}
            </div>

            {/* Add new Geofence form */}
            <form onSubmit={handleCreateGeofence} className="border-t border-white/5 pt-4 flex flex-col gap-2.5">
              <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Draw New Safe Zone (Nigeria)</span>
              <div>
                <input
                  type="text"
                  placeholder="Zone Label (e.g., Unilag Main Gate)"
                  value={newGeoName}
                  onChange={(e) => setNewGeoName(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-[#F27D26]/40 font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Latitude"
                  value={newGeoLat}
                  onChange={(e) => setNewGeoLat(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
                <input
                  type="text"
                  placeholder="Longitude"
                  value={newGeoLng}
                  onChange={(e) => setNewGeoLng(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Radius (meters)"
                  value={newGeoRadius}
                  onChange={(e) => setNewGeoRadius(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-bold p-2.5 text-[10px] rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Zone
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: CORRIDOR THREAT BULLETIN MANAGER */}
        {activeSubTab === 'bulletins' && (
          <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-3 shadow-inner">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Corridor Bulletins Ingest</span>
              <span className="text-[9px] text-zinc-550 uppercase font-bold">{bulletins.length} active</span>
            </div>

            {/* List of active threat bulletins */}
            <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto">
              {bulletins.map(bull => (
                <div key={bull.id} className="bg-[#050506]/60 border border-white/5 rounded-xl p-3 text-[10px] flex items-start justify-between gap-1.5">
                  <div>
                    <span className="text-red-400 font-extrabold block">⚠️ [LVL {bull.threatLevel}] {bull.headline}</span>
                    <span className="text-zinc-500 font-mono text-[9px] mt-0.5 block">
                      Center: {bull.lat.toFixed(4)}, {bull.lng.toFixed(4)} • Impact: {bull.impactRadiusMeters}m
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Add new Threat bulletin form */}
            <form onSubmit={handleCreateBulletin} className="border-t border-white/5 pt-4 flex flex-col gap-2.5">
              <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Inject Threat Bulletins Coordinates</span>
              
              <input
                type="text"
                placeholder="Bulletin headline (e.g. Armed robbery at Tollgate)"
                value={newBullHeadline}
                onChange={(e) => setNewBullHeadline(e.target.value)}
                className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-[#F27D26]/40 font-sans"
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Lat"
                  value={newBullLat}
                  onChange={(e) => setNewBullLat(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
                <input
                  type="text"
                  placeholder="Lng"
                  value={newBullLng}
                  onChange={(e) => setNewBullLng(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
                <select
                  value={newBullThreat}
                  onChange={(e) => setNewBullThreat(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2 text-[10px] text-zinc-200 font-mono cursor-pointer focus:outline-none focus:border-[#F27D26]/40"
                >
                  <option value="5">Threat: 5 (High)</option>
                  <option value="4">Threat: 4</option>
                  <option value="3">Threat: 3</option>
                  <option value="2">Threat: 2</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Impact (meters)"
                  value={newBullRadius}
                  onChange={(e) => setNewBullRadius(e.target.value)}
                  className="w-full bg-[#050506] border border-white/5 rounded-xl p-2.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-[#F27D26]/40"
                />
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-500 text-white font-bold p-2.5 text-[10px] rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ingest Bulletin
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: B2B MASS BROADCAST */}
        {activeSubTab === 'broadcast' && (
          <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-3 shadow-inner">
            <div className="flex items-center gap-2 text-zinc-200 font-bold border-b border-white/5 pb-3">
              <MessageSquare className="h-4 w-4 text-[#F27D26]" />
              <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">B2B Mass Broadcast Control</span>
            </div>
            
            <p className="text-[10px] text-zinc-550 leading-relaxed font-sans">
              Broadcasting sends an instantaneous siren-style lockscreen warning to all student or staff nodes currently tracked inside active geofences.
            </p>

            <form onSubmit={handleSendMassBroadcast} className="flex flex-col gap-2.5 mt-1">
              <textarea
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="LOCKDOWN PROTOCOL ENGAGED: Active civil threat reported near main campus gate. Remain indoors until resolved."
                className="w-full h-24 bg-[#050506] border border-white/5 rounded-xl p-3 text-[10px] text-zinc-200 placeholder-zinc-550 focus:outline-none focus:border-[#F27D26]/40 leading-relaxed font-sans"
              />
              
              <button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 px-3 text-[10px] rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Bell className="h-3.5 w-3.5 text-white animate-pulse" />
                Push Emergency Broadcast
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: HISTORICAL BREADCRUMBS SENSING / LOGS */}
        {activeSubTab === 'beacons' && (
          <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-2.5 shadow-inner">
            <div className="flex items-center gap-1.5 text-zinc-200 font-bold border-b border-white/5 pb-3">
              <TrendingUp className="h-4 w-4 text-purple-400" />
              <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Historical Breadcrumbs</span>
            </div>

            <p className="text-[10px] text-zinc-550 leading-relaxed font-sans">
              Logs user GPS breadcrumbs for the last 24 hours to construct proven safe routes during grid failures. Select a user to filter.
            </p>

            <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto">
              {selectedUserId ? (
                telemetryLogs
                  .filter(l => l.userId === selectedUserId)
                  .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
                  .map((log) => (
                    <div key={log.id} className="bg-[#050506]/60 border border-white/5 p-2.5 rounded-xl text-[10px] flex justify-between font-mono animate-fade-in">
                      <span className="text-zinc-300 font-bold">{log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}</span>
                      <span className="text-zinc-500 font-mono text-[9px]">{new Date(log.recordedAt).toLocaleTimeString()} ({log.networkState})</span>
                    </div>
                  ))
              ) : (
                <span className="text-zinc-650 block italic text-[10px] text-center py-4 font-sans">Select an active beacon node above to render breadcrumb trails</span>
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
