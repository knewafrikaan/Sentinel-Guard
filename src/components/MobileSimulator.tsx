import React, { useState, useEffect, useRef } from 'react';
import { User, NetworkState, SecurityAlert } from '../types';
import { 
  Smartphone, 
  Battery, 
  Wifi, 
  Signal, 
  Lock, 
  Shield, 
  Play, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Send, 
  Radio, 
  Compass, 
  Eye, 
  CloudSun 
} from 'lucide-react';

interface MobileSimulatorProps {
  currentUser: User;
  onUpdateTelemetry: (payload: any) => Promise<any>;
  onTriggerAlert: (alertType: string, lat: number, lng: number, ambientAudioUrl?: string) => Promise<any>;
  activeAlerts: SecurityAlert[];
  injectedCoords: { lat: number; lng: number } | null;
}

export default function MobileSimulator({
  currentUser,
  onUpdateTelemetry,
  onTriggerAlert,
  activeAlerts,
  injectedCoords
}: MobileSimulatorProps) {
  // Simulator configurations
  const [lat, setLat] = useState<number>(6.4359); // default Lekki
  const [lng, setLng] = useState<number>(3.4475);
  const [battery, setBattery] = useState<number>(85);
  const [network, setNetwork] = useState<NetworkState>('4G');
  const [isMoving, setIsMoving] = useState<boolean>(true);
  const [transitState, setTransitState] = useState<'In Transit' | 'Arrived Safely' | 'Off-Grid Mode'>('In Transit');

  // Input states
  const [pinInput, setPinInput] = useState<string>('');
  const [isScreenLocked, setIsScreenLocked] = useState<boolean>(false);
  
  // Duress PIN variables
  const [duressActive, setDuressActive] = useState<boolean>(false);

  // Dead Man Switch variables
  const [deadManActive, setDeadManActive] = useState<boolean>(false);
  const [deadManDestination, setDeadManDestination] = useState<string>('Night drive: Lagos to Ibadan');
  const [deadManSeconds, setDeadManSeconds] = useState<number>(10); // default 10 seconds for quick testing
  const [deadManRemaining, setDeadManRemaining] = useState<number>(0);
  const [showCheckInPrompt, setShowCheckInPrompt] = useState<boolean>(false);
  const [checkInRemaining, setCheckInRemaining] = useState<number>(10); // 10 seconds to enter PIN
  const [escalationTriggered, setEscalationTriggered] = useState<boolean>(false);

  // Fallback logs
  const [smsLogs, setSmsLogs] = useState<string[]>([]);
  const [apiResponse, setApiResponse] = useState<{ status: string; message: string } | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const checkInTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Update simulator coordinates when dispatcher map clicks
  useEffect(() => {
    if (injectedCoords) {
      setLat(injectedCoords.lat);
      setLng(injectedCoords.lng);
      triggerTelemetryUpdate(injectedCoords.lat, injectedCoords.lng, battery, network);
    }
  }, [injectedCoords]);

  // Periodic simulated telemetry update (every 10 seconds if moving)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isMoving && !deadManActive && transitState !== 'Off-Grid Mode') {
        // Add tiny random walking jitter to simulate real travel
        const latJitter = (Math.random() - 0.5) * 0.003;
        const lngJitter = (Math.random() - 0.5) * 0.003;
        setLat(prev => {
          const newLat = Number((prev + latJitter).toFixed(6));
          // Keep battery slowly draining
          setBattery(b => Math.max(1, b - 1));
          return newLat;
        });
        setLng(prev => {
          const newLng = Number((prev + lngJitter).toFixed(6));
          triggerTelemetryUpdate(lat, newLng, battery, network);
          return newLng;
        });
      } else if (!isMoving) {
        // Accelerometer passive battery saving mode
        // PRD: "If the device accelerometer detects zero movement, GPS hardware sleeps, uses passive cell triangulation"
        console.log("Accelerometer: No movement detected. GPS sleep active. Low energy passive network triangulation active.");
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [isMoving, lat, lng, battery, network, deadManActive, transitState]);

  // Dead man timer counting
  useEffect(() => {
    if (deadManActive && deadManRemaining > 0) {
      timerRef.current = setTimeout(() => {
        setDeadManRemaining(prev => prev - 1);
      }, 1000);
    } else if (deadManActive && deadManRemaining === 0) {
      // Countdown expired! Demands check-in PIN
      setShowCheckInPrompt(true);
      setCheckInRemaining(10); // 10 seconds to respond
      setDeadManActive(false);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [deadManActive, deadManRemaining]);

  // Check-In countdown
  useEffect(() => {
    if (showCheckInPrompt && checkInRemaining > 0) {
      checkInTimerRef.current = setTimeout(() => {
        setCheckInRemaining(prev => prev - 1);
      }, 1000);
    } else if (showCheckInPrompt && checkInRemaining === 0) {
      // Bypasses data network on zero response! Escalation triggered!
      setShowCheckInPrompt(false);
      setEscalationTriggered(true);
      triggerDeadmanAlert();
    }

    return () => {
      if (checkInTimerRef.current) clearTimeout(checkInTimerRef.current);
    };
  }, [showCheckInPrompt, checkInRemaining]);

  // Trigger telemetry payload API
  const triggerTelemetryUpdate = async (latitude: number, longitude: number, battLvl: number, netState: NetworkState) => {
    // If netstate is offline, fail data upload and log SMS fallback!
    if (netState === 'OFFLINE') {
      const smsPayload = `[${latitude.toFixed(4)}, ${longitude.toFixed(4)}, 15m, ${battLvl}%, SMS_FALLBACK]`;
      const timestamp = new Date().toLocaleTimeString();
      setSmsLogs(prev => [
        `[${timestamp}] ❌ HTTP Post Timeout. Fallback active.`,
        `[${timestamp}] 📱 Routing native SIM GPS packet: ${smsPayload}`,
        `[${timestamp}] 🌐 Sent encrypted SMS coordinates to Cloud Telephony (+234-700-SENTINEL)...`,
        ...prev
      ]);
      return;
    }

    // Normal API upload
    try {
      const resp = await onUpdateTelemetry({
        userId: currentUser.id,
        payload: [latitude, longitude, isMoving ? 10 : 100, battLvl, netState]
      });
      setApiResponse(resp);
    } catch (err) {
      console.error("Telemetry upload failure:", err);
    }
  };

  // UI Panic Button Trigger
  const handlePanicButton = async () => {
    const audioUrl = "https://s3.eu-west-2.amazonaws.com/sentinel-recordings/ambient_" + Date.now() + ".mp3";
    await onTriggerAlert("PANIC_BUTTON", lat, lng, audioUrl);
    triggerTelemetryUpdate(lat, lng, battery, network);
    alert("🚨 SENTINEL PANIC INITIATED: Encrypted distress coordinates & ambient mic audio recording dispatched to super administrators!");
  };

  // Silent Duress Trigger
  const handleSilentDuress = async () => {
    setDuressActive(true);
    const audioUrl = "https://s3.eu-west-2.amazonaws.com/sentinel-recordings/silent_ambient_" + Date.now() + ".mp3";
    await onTriggerAlert("DURESS_PIN", lat, lng, audioUrl);
    // Behind the scenes, lock GPS to live 5G tracking bypassing accelerometer sleep
    setNetwork("5G");
    setIsMoving(true);
    triggerTelemetryUpdate(lat, lng, battery, "5G");
  };

  // Dead-Man's Switch High Alert escalation
  const triggerDeadmanAlert = async () => {
    const audioUrl = "https://s3.eu-west-2.amazonaws.com/sentinel-recordings/deadman_" + Date.now() + ".mp3";
    await onTriggerAlert("DEAD_MAN_SWITCH", lat, lng, audioUrl);
    
    // Simulate SMS backup
    const timestamp = new Date().toLocaleTimeString();
    setSmsLogs(prev => [
      `[${timestamp}] 🚨 [DEAD-MAN EXPIRY] No check-in PIN entered. Incapacitation assumed.`,
      `[${timestamp}] 📞 Initiating voice automated GSM calls to emergency protectors.`,
      `[${timestamp}] 📱 SMS broadcast with GPS maps link: https://maps.google.com/?q=${lat},${lng}`,
      ...prev
    ]);
  };

  // Handle PIN Keyboard Input
  const handlePinKeyPress = (val: string) => {
    if (pinInput.length < 4) {
      const nextInput = pinInput + val;
      setPinInput(nextInput);

      if (nextInput.length === 4) {
        // Evaluate PIN
        if (nextInput === currentUser.duressPin) {
          // Silent Duress PIN typed! Show fake interface
          handleSilentDuress();
          setPinInput('');
        } else if (nextInput === currentUser.masterPin) {
          // Master PIN disarms Deadman / checks in / unlocks
          if (showCheckInPrompt) {
            setShowCheckInPrompt(false);
            setDeadManActive(false);
            setEscalationTriggered(false);
            alert("✓ Identity verified. Dead-Man's Switch disarmed successfully.");
          } else if (escalationTriggered) {
            setEscalationTriggered(false);
            alert("✓ Emergency alert canceled. Protectors informed.");
          } else {
            setDuressActive(false); // turn off fake safe view
            setIsScreenLocked(false);
          }
          setPinInput('');
        } else {
          // Wrong PIN
          alert("Incorrect Security PIN. Please try again.");
          setPinInput('');
        }
      }
    }
  };

  const startDeadManTimer = () => {
    setDeadManRemaining(deadManSeconds);
    setDeadManActive(true);
    setShowCheckInPrompt(false);
    setEscalationTriggered(false);
  };

  return (
    <div id="mobile-simulator" className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#0D0D10] p-5 rounded-xl border border-white/10 shadow-2xl">
      
      {/* Col 1: Smartphone UI Frame (7 Cols) */}
      <div className="lg:col-span-6 xl:col-span-7 flex flex-col items-center justify-center p-2">
        <div className="relative w-[285px] h-[580px] rounded-[42px] border-[12px] border-zinc-900 bg-[#050506] shadow-2xl flex flex-col overflow-hidden ring-4 ring-[#F27D26]/25 shadow-[#F27D26]/5">
          
          {/* Top Speaker/Notch Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-900 rounded-b-2xl z-50 flex items-center justify-center">
            <div className="w-12 h-1 bg-[#050506] rounded-full mb-1"></div>
          </div>

          {/* Smartphone Screen Area */}
          <div className="flex-1 flex flex-col bg-[#050506] relative pt-7 font-sans text-zinc-100 select-none overflow-hidden">
            
            {/* Status Bar */}
            <div className="h-6 px-5 flex items-center justify-between text-[10px] font-mono font-medium text-zinc-400 bg-black/80 z-40 backdrop-blur-sm">
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <div className="flex items-center gap-1.5">
                {network !== 'OFFLINE' ? (
                  <span className="text-emerald-500 text-[9px] font-bold">{network}</span>
                ) : (
                  <span className="text-rose-500 text-[9px] font-bold">X OFFLINE</span>
                )}
                <Wifi className={`h-3 w-3 ${network === 'OFFLINE' ? 'text-zinc-600' : 'text-zinc-300'}`} />
                <Signal className={`h-3 w-3 ${network === 'OFFLINE' ? 'text-zinc-600' : 'text-zinc-300'}`} />
                <span className="text-[9px]">{battery}%</span>
                <Battery className={`h-3 w-3 ${battery < 20 ? 'text-rose-500 animate-pulse' : 'text-zinc-300'}`} />
              </div>
            </div>

            {/* FAKE SAFE INTERFACE (If Silent Duress PIN entered) */}
            {duressActive ? (
              <div className="absolute inset-0 bg-[#070E1B] flex flex-col z-40 p-5 pt-12 animate-fade-in">
                {/* innocuous Weather App UI */}
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <CloudSun className="h-16 w-16 text-amber-400 animate-pulse" />
                  <h3 className="text-2xl font-bold font-display mt-2 text-white">SafeWeather</h3>
                  <p className="text-xs text-zinc-500 font-mono uppercase tracking-widest text-[9px]">Lagos Regional Core</p>
                  
                  <div className="mt-6 bg-[#0B1528] border border-blue-500/20 p-4 rounded-2xl w-full">
                    <div className="text-3xl font-bold text-white font-mono">31°C</div>
                    <div className="text-[10px] text-zinc-400 uppercase tracking-widest mt-1">Lekki Phase 1, Lagos</div>
                    <div className="text-[11px] text-sky-400 font-semibold mt-2">Sunny with light coastal breeze</div>
                  </div>

                  <div className="mt-3 bg-[#0B1528] border border-blue-500/10 p-3.5 rounded-2xl w-full text-left text-[10px] text-zinc-400">
                    <span className="text-zinc-300 font-bold block mb-1">SAFETY FORECASTS:</span>
                    No storm alerts active in Lagos area. Comms channels open.
                  </div>
                </div>
                
                {/* Safe lock banner */}
                <div className="border-t border-white/5 pt-3 text-center text-[9px] text-zinc-650 font-mono">
                  Version 4.12.0 • Security Sandbox Certified
                </div>
              </div>
            ) : showCheckInPrompt ? (
              /* DEAD-MAN'S CHECK-IN PROMPT SCREEN */
              <div className="absolute inset-0 bg-[#1D1105] z-40 p-5 pt-12 flex flex-col justify-between text-center animate-pulse border border-amber-500/40 rounded-3xl m-1">
                <div>
                  <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto animate-bounce mt-6" />
                  <h3 className="text-md font-bold font-display text-white mt-3 uppercase tracking-wider">DEAD-MAN FAILSAFE PROTOCOL</h3>
                  <p className="text-[10px] text-amber-300/80 mt-1.5 leading-relaxed font-sans">Enter secure Master PIN to disarm automatic protector escalation loop.</p>
                </div>

                <div className="my-2">
                  <span className="text-4xl font-mono font-extrabold text-white block">{checkInRemaining}s</span>
                  <span className="text-[9px] tracking-widest uppercase text-amber-500 font-bold block mt-1">TIMER REMAINING</span>
                </div>

                {/* PIN Display and Keyboard */}
                <div className="mb-6">
                  <div className="flex justify-center gap-2.5 mb-4">
                    {[0, 1, 2, 3].map((idx) => (
                      <div 
                        key={idx} 
                        className={`w-3.5 h-3.5 rounded-full border border-white/40 flex items-center justify-center ${
                          pinInput.length > idx ? 'bg-white' : 'bg-transparent'
                        }`}
                      ></div>
                    ))}
                  </div>

                  {/* Num Keyboard */}
                  <div className="grid grid-cols-3 gap-2.5 max-w-[180px] mx-auto text-sm font-semibold text-white">
                    {['1','2','3','4','5','6','7','8','9','C','0','⌫'].map((key) => (
                      <button
                        key={key}
                        onClick={() => {
                          if (key === 'C') setPinInput('');
                          else if (key === '⌫') setPinInput(p => p.slice(0, -1));
                          else handlePinKeyPress(key);
                        }}
                        className="h-9 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/5 font-mono"
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : escalationTriggered ? (
              /* HIGH-ALERT ESCALATION SCREEN (Offline / Incapacitated) */
              <div className="absolute inset-0 bg-[#1D0609] z-40 p-5 pt-12 flex flex-col justify-between text-center border border-red-500/50 rounded-3xl m-1 animate-pulse">
                <div>
                  <AlertTriangle className="h-12 w-12 text-red-500 mx-auto animate-pulse mt-6" />
                  <h3 className="text-md font-bold font-display text-white mt-3 uppercase tracking-wider">SENTINEL ESCALATED</h3>
                  <p className="text-[10px] text-red-300/80 mt-1.5 leading-relaxed">Data link timeout / switch expiration. Booting native SMS-GSM pipeline protocols.</p>
                </div>

                <div className="bg-black/50 border border-red-500/20 p-3 rounded-xl text-left text-[9px] font-mono text-red-100 max-h-36 overflow-y-auto leading-relaxed">
                  <span className="font-bold block text-red-400 mb-1">AUTOMATED TELEPHONY OUTBOUND:</span>
                  - Sending GPS coordinates via GSM SMS...<br/>
                  - Alerting: Tunde Adebayo (+2348031...)<br/>
                  - Broadcasting synthetic Voice message...<br/>
                  - Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)}
                </div>

                {/* Cancel Emergency button (demands Master PIN) */}
                <div className="mb-4">
                  <p className="text-[9px] text-zinc-400 mb-2">Cancel crisis protocol (Master PIN required):</p>
                  <div className="flex justify-center gap-2 mb-3">
                    {[0, 1, 2, 3].map((idx) => (
                      <div 
                        key={idx} 
                        className={`w-2.5 h-2.5 rounded-full border border-red-500/30 ${
                          pinInput.length > idx ? 'bg-red-500 border-red-500' : 'bg-transparent'
                        }`}
                      ></div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 max-w-[150px] mx-auto text-[10px] text-white">
                    {['1','2','3','4','5','6','7','8','9','C','0','⌫'].map((key) => (
                      <button
                        key={key}
                        onClick={() => {
                          if (key === 'C') setPinInput('');
                          else if (key === '⌫') setPinInput(p => p.slice(0, -1));
                          else handlePinKeyPress(key);
                        }}
                        className="h-7.5 rounded-lg bg-red-950/40 hover:bg-red-900/40 border border-red-500/15 font-mono cursor-pointer transition-colors"
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col p-4 justify-between">
                
                {/* Header App logo */}
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-[#F27D26]" />
                    <span className="font-display font-bold text-[10px] tracking-widest text-white">SENTINEL</span>
                  </div>
                  <div className="flex items-center gap-1 text-[8px] font-mono text-zinc-500 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    SECURE NODE
                  </div>
                </div>

                {/* Node Identity card */}
                <div className="bg-[#0F0F12]/90 border border-white/5 rounded-2xl p-3.5 my-2.5 shadow-inner">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-mono font-bold text-[#F27D26] uppercase tracking-wider">Active Beacon</span>
                    <Radio className="h-3.5 w-3.5 text-zinc-500 animate-pulse" />
                  </div>
                  <div className="text-xs font-bold text-white tracking-wide">{currentUser.fullName}</div>
                  <div className="text-[9px] font-mono text-zinc-450 mt-1 flex justify-between">
                    <span>GPS: {lat.toFixed(4)}, {lng.toFixed(4)}</span>
                    <span className="text-[#F27D26] font-bold uppercase text-[8px]">{transitState}</span>
                  </div>
                </div>

                {/* Dead-man Switch Active widget */}
                {deadManRemaining > 0 && (
                  <div className="bg-[#1D1105]/80 border border-amber-500/20 p-2.5 rounded-xl my-1.5 animate-pulse">
                    <div className="flex justify-between items-center text-[8px] text-amber-500 font-bold uppercase tracking-widest font-mono">
                      <span>Dead-Man Armed</span>
                      <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping"></span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-[10px] text-amber-200/90 italic truncate max-w-[150px]">"{deadManDestination}"</span>
                      <span className="text-sm font-mono font-bold text-amber-400">{deadManRemaining}s</span>
                    </div>
                  </div>
                )}

                {/* Persistent Big Emergency Trigger Area */}
                <div className="flex flex-col items-center my-3">
                  <button
                    onClick={handlePanicButton}
                    className="w-24 h-24 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 transition-all flex flex-col items-center justify-center border-4 border-red-950 shadow-[0_0_15px_rgba(239,68,68,0.3)] text-white group cursor-pointer"
                  >
                    <AlertTriangle className="h-7 w-7 animate-pulse text-white mb-0.5 group-hover:scale-110 transition-transform" />
                    <span className="font-display text-[9px] font-black tracking-widest uppercase text-white">TAP PANIC</span>
                  </button>
                  <span className="text-[8px] font-mono text-zinc-500 uppercase mt-2.5 text-center tracking-wider max-w-[190px] leading-relaxed">
                    Tap to instantly trigger encrypted SMS & ambient micro-record dispatch
                  </span>
                </div>

                {/* App options inside device */}
                <div className="grid grid-cols-2 gap-2 my-1">
                  {/* Status Toggle option */}
                  <div className="bg-[#0F0F12] border border-white/5 rounded-xl p-2.5 flex flex-col justify-between">
                    <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-wider font-bold">NODE STATUS</span>
                    <select
                      value={transitState}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setTransitState(val);
                        if (val === 'Off-Grid Mode') {
                          setNetwork('OFFLINE');
                          triggerTelemetryUpdate(lat, lng, battery, 'OFFLINE');
                        } else {
                          setNetwork('4G');
                          triggerTelemetryUpdate(lat, lng, battery, '4G');
                        }
                      }}
                      className="text-[10px] font-sans font-bold bg-transparent text-white focus:outline-none border-none mt-1 cursor-pointer"
                    >
                      <option className="bg-[#050506]" value="In Transit">In Transit</option>
                      <option className="bg-[#050506]" value="Arrived Safely">Arrived Safely</option>
                      <option className="bg-[#050506]" value="Off-Grid Mode">Off-Grid</option>
                    </select>
                  </div>

                  {/* Lock device simulate button */}
                  <button
                    onClick={() => {
                      setIsScreenLocked(true);
                      setPinInput('');
                    }}
                    className="bg-[#0F0F12] border border-white/5 rounded-xl p-2.5 text-left hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-wider block font-bold">LOCK SCREEN</span>
                    <span className="text-[10px] font-mono font-bold text-zinc-300 flex items-center gap-1 mt-1">
                      <Lock className="h-3 w-3 text-zinc-500" />
                      Secure Device
                    </span>
                  </button>
                </div>

                {/* Phone bottom back bar */}
                <div className="h-1.5 w-24 bg-zinc-800 rounded-full mx-auto mt-2.5"></div>
              </div>
            )}

            {/* SCREEN LOCK COVER OVERLAY */}
            {isScreenLocked && !showCheckInPrompt && !escalationTriggered && (
              <div className="absolute inset-0 bg-[#050506]/98 z-40 p-5 pt-12 flex flex-col justify-between text-center animate-fade-in">
                <div>
                  <Lock className="h-10 w-10 text-[#F27D26] mx-auto mt-6 animate-pulse" />
                  <h3 className="text-sm font-bold font-display text-zinc-300 mt-2 uppercase tracking-widest">DEVICE LOCKED</h3>
                  <p className="text-[9px] text-zinc-500 mt-1 font-mono">Input active node PIN passcode</p>
                </div>

                {/* PIN Dots display */}
                <div className="my-2">
                  <div className="flex justify-center gap-2 mb-4">
                    {[0, 1, 2, 3].map((idx) => (
                      <div 
                        key={idx} 
                        className={`w-3 h-3 rounded-full border border-white/10 flex items-center justify-center ${
                          pinInput.length > idx ? 'bg-[#F27D26] border-[#F27D26]' : 'bg-transparent'
                        }`}
                      ></div>
                    ))}
                  </div>

                  {/* Num Keyboard */}
                  <div className="grid grid-cols-3 gap-2 max-w-[170px] mx-auto text-xs font-semibold text-zinc-300">
                    {['1','2','3','4','5','6','7','8','9','C','0','⌫'].map((key) => (
                      <button
                        key={key}
                        onClick={() => {
                          if (key === 'C') setPinInput('');
                          else if (key === '⌫') setPinInput(p => p.slice(0, -1));
                          else handlePinKeyPress(key);
                        }}
                        className="h-8 rounded-lg bg-[#0F0F12] hover:bg-[#1A1A22] active:bg-[#F27D26]/20 border border-white/5 font-mono cursor-pointer transition-colors"
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-[8px] text-zinc-650 font-mono">
                  Sentinel Hardware Sandbox active
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Col 2: Simulated Settings & Logging Console (5 Cols) */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col gap-4 font-mono text-xs">
        
        {/* Dead-Man's Switch Configuration panel */}
        <div className="bg-[#0F0F12]/60 border border-white/5 rounded-xl p-4 shadow-inner">
          <div className="flex items-center gap-2 text-zinc-200 font-bold border-b border-white/5 pb-2.5 mb-3">
            <Radio className="h-4 w-4 text-[#F27D26]" />
            <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Dead-Man's Switch Setup</span>
          </div>
          
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Destination Route / Activity</label>
              <input
                type="text"
                value={deadManDestination}
                onChange={(e) => setDeadManDestination(e.target.value)}
                placeholder="e.g., Highway transit Lagos-Ibadan"
                className="w-full bg-[#050506] border border-white/5 rounded-lg p-2.5 text-zinc-200 mt-1 focus:outline-none focus:border-[#F27D26]/40 font-sans text-[10px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Transit Timer</label>
                <select
                  value={deadManSeconds}
                  onChange={(e) => setDeadManSeconds(Number(e.target.value))}
                  className="w-full bg-[#050506] border border-white/5 rounded-lg p-2.5 text-zinc-200 mt-1 focus:outline-none cursor-pointer text-[10px]"
                >
                  <option className="bg-[#050506]" value={10}>10 Secs (Quick Test)</option>
                  <option className="bg-[#050506]" value={30}>30 Secs</option>
                  <option className="bg-[#050506]" value={120}>2 Mins</option>
                  <option className="bg-[#050506]" value={3600}>1 Hour</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={startDeadManTimer}
                  disabled={deadManActive || showCheckInPrompt}
                  className="w-full bg-[#F27D26] hover:bg-[#D96B1A] disabled:bg-[#1A1A22] disabled:text-zinc-600 text-zinc-950 font-extrabold py-2.5 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-[10px]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Armed Timer
                </button>
              </div>
            </div>
            
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              💡 <span className="text-zinc-400 font-semibold">Testing Dead-Man switch:</span> Arm the timer and wait 10 seconds. When the timer hits 0, you must enter Master PIN <span className="text-[#F27D26] font-extrabold">{currentUser.masterPin}</span> or watch Sentinel automatically trigger high-alert escalation.
            </p>
          </div>
        </div>

        {/* Environmental Controller (Jitter, Acc, Protocol) */}
        <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 shadow-inner">
          <div className="flex items-center gap-2 text-zinc-200 font-bold border-b border-white/5 pb-3 mb-3.5">
            <Smartphone className="h-4 w-4 text-[#F27D26]" />
            <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Environmental Injectors</span>
          </div>

          <div className="flex flex-col gap-3.5 text-zinc-300">
            {/* Network protocols toggle */}
            <div>
              <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider block mb-2">Simulated Network Environment</span>
              <div className="grid grid-cols-4 gap-2">
                {(['5G', '4G', 'EDGE', 'OFFLINE'] as NetworkState[]).map(net => (
                  <button
                    key={net}
                    onClick={() => {
                      setNetwork(net);
                      if (net === 'OFFLINE') {
                        setTransitState('Off-Grid Mode');
                      } else if (transitState === 'Off-Grid Mode') {
                        setTransitState('In Transit');
                      }
                      triggerTelemetryUpdate(lat, lng, battery, net);
                    }}
                    className={`p-2 rounded-xl font-bold text-center border text-[10px] cursor-pointer transition-all active:scale-95 ${
                      network === net 
                        ? 'bg-[#F27D26]/15 border-[#F27D26] text-[#F27D26] shadow-[0_4px_12px_rgba(242,125,38,0.1)]' 
                        : 'bg-[#050506]/90 border-white/5 hover:bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>
            </div>

            {/* Accelerometer movement simulator */}
            <div className="flex justify-between items-center border-t border-white/5 pt-4">
              <div>
                <span className="text-zinc-300 font-bold block text-[10px]">Smart Battery Polling</span>
                <span className="text-[9px] text-zinc-550 block">Uses passive cell-towers if stationary</span>
              </div>
              <button
                onClick={() => {
                  const nextMove = !isMoving;
                  setIsMoving(nextMove);
                  if (nextMove) {
                    triggerTelemetryUpdate(lat, lng, battery, network);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl font-bold uppercase text-[9px] border cursor-pointer transition-all active:scale-95 ${
                  isMoving 
                    ? 'bg-[#F27D26]/15 border-[#F27D26] text-[#F27D26]' 
                    : 'bg-[#050506] border-white/5 text-zinc-500 hover:bg-[#111115]'
                }`}
              >
                {isMoving ? 'Accelerating' : 'Stationary'}
              </button>
            </div>

            {/* Battery Level drag slider */}
            <div className="border-t border-white/5 pt-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-zinc-300 font-bold text-[10px]">Node Battery Level</span>
                <span className="text-[#F27D26] font-extrabold text-[10px]">{battery}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={battery}
                onChange={(e) => {
                  const b = Number(e.target.value);
                  setBattery(b);
                  triggerTelemetryUpdate(lat, lng, b, network);
                }}
                className="w-full accent-[#F27D26] bg-[#050506] h-1.5 rounded-full cursor-pointer border border-white/5"
              />
            </div>
          </div>
        </div>

        {/* Offline SMS logs viewer */}
        <div className="bg-[#0F0F12]/40 border border-white/5 rounded-2xl p-5 flex-1 flex flex-col shadow-inner">
          <div className="flex items-center gap-2 text-zinc-200 font-bold border-b border-white/5 pb-3 mb-3">
            <Send className="h-4 w-4 text-[#F27D26]" />
            <span className="text-[10px] text-zinc-200 font-bold uppercase tracking-widest font-display text-[#F27D26]">Offline SMS Fallback Raw Logs</span>
          </div>

          <div className="flex-1 bg-[#050506]/90 border border-white/5 rounded-xl p-3 text-[10px] font-mono leading-relaxed overflow-y-auto max-h-[160px] min-h-[100px] text-zinc-400">
            {smsLogs.length === 0 ? (
              <span className="text-zinc-650 block italic text-center py-4">No offline fallback events triggered. Toggle Simulated Network to 'OFFLINE' to test native encrypted SMS broadcasts.</span>
            ) : (
              smsLogs.map((log, idx) => (
                <div key={idx} className={log.includes('🚨') ? 'text-rose-500 font-extrabold border-l-2 border-rose-500 pl-1.5 my-1' : log.includes('📱') ? 'text-[#F27D26]' : 'text-zinc-400'}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
