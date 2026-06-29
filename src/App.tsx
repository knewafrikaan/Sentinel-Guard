import React, { useState, useEffect } from 'react';
import { 
  User, 
  Organization, 
  OrganizationMember, 
  Geofence, 
  RegionalBulletin, 
  TelemetryLog, 
  SecurityAlert, 
  DeadManTimer 
} from './types';
import MapContainer from './components/MapContainer';
import MobileSimulator from './components/MobileSimulator';
import CommandPortal from './components/CommandPortal';
import ArchitectView from './components/ArchitectView';
import { 
  Shield, 
  Radio, 
  Cpu, 
  Smartphone, 
  Compass, 
  Users, 
  AlertOctagon, 
  Activity, 
  HelpCircle,
  Volume2
} from 'lucide-react';

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'command' | 'mobile' | 'architect'>('command');

  // Backend state
  const [users, setUsers] = useState<User[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryLog[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [bulletins, setBulletins] = useState<RegionalBulletin[]>([]);
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlert[]>([]);
  const [deadManTimers, setDeadManTimers] = useState<DeadManTimer[]>([]);
  const [massBroadcasts, setMassBroadcasts] = useState<any[]>([]);

  // Selected state
  const [selectedUserId, setSelectedUserId] = useState<string | null>("user-2"); // default to Amara Adebayo
  const [injectedCoords, setInjectedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Live real-time clock state for GMT+1 (West Africa / Nigeria time)
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Lagos',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      };
      const formatter = new Intl.DateTimeFormat([], options);
      setCurrentTime(`${formatter.format(now)} GMT+1`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Load and sync state from the Express backend API
  const fetchState = async () => {
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setOrganizations(data.organizations);
        setMembers(data.members);
        setTelemetryLogs(data.telemetryLogs);
        setGeofences(data.geofences);
        setBulletins(data.bulletins);
        setSecurityAlerts(data.securityAlerts);
        setDeadManTimers(data.deadManTimers);
        setMassBroadcasts(data.massBroadcasts);
      }
    } catch (err) {
      console.warn("Could not sync state from backend server. Using local memory state:", err);
    }
  };

  // Poll state every 3 seconds to keep Tactical Command Portal updated with simulated device tracking
  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, []);

  // API Call: Ingest Telemetry GPS logs
  const handleUpdateTelemetry = async (payload: any) => {
    try {
      const res = await fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        // Trigger sound/alert warning if geofence breach or threat intersection occurs!
        if (data.alertActive) {
          console.warn(`[SENTINEL AUDIBLE WARNING] ${data.message}`);
        }
        fetchState();
        return data;
      }
    } catch (err) {
      console.error("Telemetry update API failure:", err);
    }
  };

  // API Call: Trigger Security Crisis Alert (Panic/Duress)
  const handleTriggerAlert = async (alertType: string, lat: number, lng: number, ambientAudioUrl?: string) => {
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          alertType,
          latitude: lat,
          longitude: lng,
          ambientAudioUrl
        })
      });
      if (res.ok) {
        const data = await res.json();
        fetchState();
        return data.alert;
      }
    } catch (err) {
      console.error("Trigger alert API failure:", err);
    }
  };

  // API Call: Ingest New Geofence Zone
  const handleAddGeofence = async (geofenceData: any) => {
    try {
      const res = await fetch('/api/geofences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geofenceData)
      });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Add geofence API failure:", err);
    }
  };

  // API Call: Ingest New Corridor Bulletin
  const handleAddBulletin = async (bulletinData: any) => {
    try {
      const res = await fetch('/api/bulletins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bulletinData)
      });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Add bulletin API failure:", err);
    }
  };

  // API Call: Resolve active security alert
  const handleResolveAlert = async (alertId: string, resolvedBy: string, status?: string) => {
    try {
      const res = await fetch('/api/alerts/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId, resolvedByUserId: resolvedBy, status })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Resolve alert API failure:", err);
    }
  };

  // API Call: Send mass dispatcher broadcast warning
  const handleSendBroadcast = async (message: string) => {
    try {
      const res = await fetch('/api/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: "org-1", message })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Mass broadcast API failure:", err);
    }
  };

  // Inject coordinate from Map click to Mobile simulator input
  const handleInjectLocation = (lat: number, lng: number) => {
    setInjectedCoords({ lat, lng });
    // Switch to Mobile Simulator view automatically so the user can see how the device reacts
    setActiveTab('mobile');
  };

  const currentUserObj = users.find(u => u.id === selectedUserId) || users[1]; // fallback to Amara Adebayo

  // Calculate current active warnings to trigger flashing visual notification
  const activeAlertsCount = securityAlerts.filter(a => a.status === 'ACTIVE' || a.status === 'ESCALATED_TO_GSM').length;

  return (
    <div id="sentinel-app-frame" className="min-h-screen bg-[#070709] text-[#E0E0E0] flex flex-col md:flex-row font-sans select-none antialiased overflow-x-hidden relative p-3 md:p-4 gap-3 md:gap-4 h-screen">
      
      {/* 1. Left Control Rail (Sleek floating Bento navigation) */}
      <aside className="w-full md:w-20 bg-[#0F0F12]/95 border border-white/5 flex flex-row md:flex-col items-center justify-between md:justify-start px-6 py-4 md:px-0 md:py-6 gap-6 md:space-y-8 z-20 shadow-xl shrink-0 rounded-2xl md:rounded-3xl">
        
        {/* Brand Shield Logo with custom glow */}
        <div className="w-12 h-12 bg-[#F27D26] rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(242,125,38,0.25)] cursor-default select-none transition-transform hover:scale-105 duration-300">
          <span className="font-black text-black text-xl font-display">S</span>
        </div>

        {/* Tactical navigation tabs */}
        <div className="flex flex-row md:flex-col items-center gap-3.5 md:gap-5">
          <button
            onClick={() => setActiveTab('command')}
            className={`p-3 rounded-xl border transition-all cursor-pointer relative group ${
              activeTab === 'command'
                ? 'bg-white/5 border-[#F27D26]/60 text-[#F27D26] shadow-[0_0_10px_rgba(242,125,38,0.2)]'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
            title="Tactical Map"
          >
            <Compass className="h-5.5 w-5.5" />
            <span className="absolute left-1/2 -translate-x-1/2 md:left-full md:translate-x-3 top-full md:top-1/2 md:-translate-y-1/2 mt-1 md:mt-0 px-2 py-1 rounded bg-zinc-950 text-[9px] text-zinc-300 font-mono tracking-wider uppercase border border-white/5 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Tactical Map
            </span>
          </button>

          <button
            onClick={() => setActiveTab('mobile')}
            className={`p-3 rounded-xl border transition-all cursor-pointer relative group ${
              activeTab === 'mobile'
                ? 'bg-white/5 border-[#F27D26]/60 text-[#F27D26] shadow-[0_0_10px_rgba(242,125,38,0.2)]'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
            title="Handset Simulator"
          >
            <Smartphone className="h-5.5 w-5.5" />
            <span className="absolute left-1/2 -translate-x-1/2 md:left-full md:translate-x-3 top-full md:top-1/2 md:-translate-y-1/2 mt-1 md:mt-0 px-2 py-1 rounded bg-zinc-950 text-[9px] text-zinc-300 font-mono tracking-wider uppercase border border-white/5 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Handset Sim
            </span>
          </button>

          <button
            onClick={() => setActiveTab('architect')}
            className={`p-3 rounded-xl border transition-all cursor-pointer relative group ${
              activeTab === 'architect'
                ? 'bg-white/5 border-[#F27D26]/60 text-[#F27D26] shadow-[0_0_10px_rgba(242,125,38,0.2)]'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
            title="Architect Desk"
          >
            <Cpu className="h-5.5 w-5.5" />
            <span className="absolute left-1/2 -translate-x-1/2 md:left-full md:translate-x-3 top-full md:top-1/2 md:-translate-y-1/2 mt-1 md:mt-0 px-2 py-1 rounded bg-zinc-950 text-[9px] text-zinc-300 font-mono tracking-wider uppercase border border-white/5 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Architect Desk
            </span>
          </button>
        </div>

        {/* Flashing SOS beacon at rail bottom */}
        <div className="md:mt-auto flex flex-col items-center">
          {activeAlertsCount > 0 ? (
            <div className="w-10 h-10 rounded-full bg-rose-600 flex items-center justify-center animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.75)] cursor-help" title={`${activeAlertsCount} active security emergencies`}>
              <span className="text-[10px] font-black text-white font-mono">SOS</span>
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-500">
              <Shield className="h-4.5 w-4.5" />
            </div>
          )}
        </div>
      </aside>

      {/* 2. Main Workspace Content Area (Beautiful unified Bento frame) */}
      <div className="flex-1 flex flex-col relative rounded-2xl md:rounded-3xl bg-[#0C0C0F]/60 border border-white/5 overflow-hidden shadow-2xl h-full">
        
        {/* Header Panel with GMT+1 clock & network indicators */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-4 md:px-8 bg-[#0F0F12]/80 backdrop-blur-md shrink-0 z-10">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#F27D26] font-display">
                Sentinel Control Dashboard
              </span>
              {activeAlertsCount > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 border border-rose-500/30 animate-pulse text-[8px] text-rose-400 font-mono font-bold tracking-widest">
                  CRISIS ACTIVE
                </span>
              )}
            </div>
            <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider mt-0.5">
              Halogen Security Systems • {users.length} Active Monitored Nodes
            </span>
          </div>

          <div className="flex items-center space-x-6">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-mono font-medium tracking-wide text-[#E0E0E0]">{currentTime || "00:00:00 GMT+1"}</div>
              <div className="text-[9px] text-emerald-400 font-bold uppercase tracking-tighter flex items-center gap-1 justify-end mt-0.5">
                <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse"></span>
                Cloud Link Stable • 38ms Latency
              </div>
            </div>
            <div className="h-8 w-[1px] bg-white/10 hidden sm:block"></div>
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-zinc-200">K. ADEBAYO</div>
                <div className="text-[9px] text-zinc-550 uppercase font-mono tracking-widest">Fleet Dispatcher</div>
              </div>
              <div className="w-8 h-8 bg-[#0F0F12] rounded-lg border border-white/10 flex items-center justify-center text-xs font-bold text-[#F27D26] shadow-[0_0_8px_rgba(242,125,38,0.15)]">
                KA
              </div>
            </div>
          </div>
        </header>

        {/* Primary View Area wrapper (Internally scrollable desktop canvas) */}
        <main className="flex-1 p-4 md:p-6 w-full flex flex-col gap-5 md:gap-6 z-10 overflow-y-auto">

          {/* SIREN LOCKDOWN OVERLAY (Triggered when a mass broadcast is sent in B2B mode) */}
          {massBroadcasts.length > 0 && (() => {
            const latestBroadcast = massBroadcasts[massBroadcasts.length - 1];
            // Render lockdown siren message if sent in last 8 seconds
            const isFresh = (Date.now() - new Date(latestBroadcast.sentAt).getTime()) < 8000;
            if (!isFresh) return null;

            return (
              <div className="fixed inset-0 z-50 bg-[#451212]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center border-2 border-red-500 rounded-3xl m-4 shadow-2xl animate-fade-in">
                <div className="bg-red-900/40 p-5 rounded-full border border-red-500 animate-ping mb-6">
                  <Volume2 className="h-16 w-16 text-red-500" />
                </div>
                <h2 className="text-3xl font-black font-display tracking-widest text-white uppercase animate-pulse">
                  EMERGENCY SIREN BROADCAST
                </h2>
                <div className="max-w-xl bg-black/90 border border-red-500 rounded-2xl p-5 mt-4 text-lg font-mono font-bold text-red-100 shadow-2xl leading-relaxed">
                  "{latestBroadcast.message}"
                </div>
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-mono mt-6">
                  Broadcasting coordinates to Halogen Dispatchers • Standby for GSM Call Bypass...
                </p>
              </div>
            );
          })()}

          {/* MODE 1: TACTICAL COMMAND PORTAL */}
          {activeTab === 'command' && (
            <div className="flex flex-col gap-5 md:gap-6 animate-fade-in">
              <MapContainer
                telemetryLogs={telemetryLogs}
                geofences={geofences}
                bulletins={bulletins}
                securityAlerts={securityAlerts}
                users={users}
                selectedUserId={selectedUserId}
                onSelectUser={setSelectedUserId}
                onInjectLocation={handleInjectLocation}
              />

              <CommandPortal
                users={users}
                organizations={organizations}
                selectedUserId={selectedUserId}
                onSelectUser={setSelectedUserId}
                geofences={geofences}
                bulletins={bulletins}
                securityAlerts={securityAlerts}
                telemetryLogs={telemetryLogs}
                onAddGeofence={handleAddGeofence}
                onAddBulletin={handleAddBulletin}
                onResolveAlert={handleResolveAlert}
                onSendBroadcast={handleSendBroadcast}
                onInjectLocation={handleInjectLocation}
              />
            </div>
          )}

          {/* MODE 2: AGENT MOBILE SIMULATOR */}
          {activeTab === 'mobile' && currentUserObj && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <div className="bg-[#0F0F12] border border-white/5 p-4.5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-mono text-xs shadow-lg">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#F27D26]" />
                  <span className="text-zinc-200 font-bold uppercase tracking-wider">Select Simulated Device:</span>
                </div>
                <select
                  value={selectedUserId || ""}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    setInjectedCoords(null);
                  }}
                  className="bg-[#050506] border border-white/10 text-zinc-200 rounded-xl p-2.5 focus:outline-none focus:border-[#F27D26]/40 cursor-pointer min-w-[240px]"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({members.find(m => m.userId === u.id)?.role.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>

              <MobileSimulator
                currentUser={currentUserObj}
                onUpdateTelemetry={handleUpdateTelemetry}
                onTriggerAlert={handleTriggerAlert}
                activeAlerts={securityAlerts}
                injectedCoords={injectedCoords}
              />
            </div>
          )}

          {/* MODE 3: ARCHITECT & DATA INGESTION ENGINE */}
          {activeTab === 'architect' && (
            <div className="animate-fade-in">
              <ArchitectView />
            </div>
          )}

        </main>

        {/* Bento Footer */}
        <footer className="border-t border-white/5 bg-[#0F0F12]/80 px-6 py-3.5 text-center text-[9px] font-mono text-zinc-500 shrink-0 uppercase tracking-wider">
          Sentinel • Nigeria Security Tactical Tracking & Emergency Dispatch Pipeline • June 2026
        </footer>
      </div>

      {/* 3. Soft Ambient Background Glows */}
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#F27D26]/[0.02] blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/[0.01] blur-[120px] pointer-events-none z-0"></div>

    </div>
  );
}
