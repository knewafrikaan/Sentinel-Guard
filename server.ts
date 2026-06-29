import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { 
  User, 
  Organization, 
  OrganizationMember, 
  Geofence, 
  RegionalBulletin, 
  TelemetryLog, 
  SecurityAlert, 
  DeadManTimer, 
  NetworkState,
  AlertType,
  AlertStatus
} from "./src/types.js";

const app = express();
app.use(express.json());

const PORT = 3000;

// ==========================================
// SIMULATED IN-MEMORY DATABASE STATE
// ==========================================

const INITIAL_USERS: User[] = [
  {
    id: "user-1",
    fullName: "Tunde Adebayo",
    phoneNumber: "+234 803 123 4567",
    masterPin: "1234",
    duressPin: "9999",
    deviceFcmToken: "token-tunde-123"
  },
  {
    id: "user-2",
    fullName: "Amara Adebayo",
    phoneNumber: "+234 815 987 6543",
    masterPin: "4321",
    duressPin: "8888",
    deviceFcmToken: "token-amara-456"
  },
  {
    id: "user-3",
    fullName: "Halogen Agent 01 (Chidi)",
    phoneNumber: "+234 902 111 2222",
    masterPin: "1111",
    duressPin: "0000",
    deviceFcmToken: "token-chidi-789"
  },
  {
    id: "user-4",
    fullName: "Halogen Agent 02 (Fatima)",
    phoneNumber: "+234 908 333 4444",
    masterPin: "2222",
    duressPin: "7777",
    deviceFcmToken: "token-fatima-101"
  }
];

const INITIAL_ORGS: Organization[] = [
  {
    id: "org-1",
    name: "The Adebayo Family",
    orgType: "B2C_FAMILY",
    isPremium: true,
    gsmCallCredits: 12
  },
  {
    id: "org-2",
    name: "Halogen Security West",
    orgType: "B2B_ENTERPRISE",
    isPremium: true,
    gsmCallCredits: 150
  }
];

const INITIAL_MEMBERS: OrganizationMember[] = [
  // Adebayo Family Roles
  { orgId: "org-1", userId: "user-1", role: "DISPATCHER_PROTECTOR" }, // Tunde is Protector
  { orgId: "org-1", userId: "user-2", role: "AGENT_DEPENDENT" },       // Amara is Dependent (no specific shift)
  
  // Halogen Security Roles
  { orgId: "org-2", userId: "user-1", role: "SUPER_ADMIN" },           // Tunde is also Super Admin here
  { orgId: "org-2", userId: "user-3", role: "AGENT_DEPENDENT", trackStartTime: "08:00", trackEndTime: "17:00" }, // Chidi is agent
  { orgId: "org-2", userId: "user-4", role: "AGENT_DEPENDENT", trackStartTime: "08:00", trackEndTime: "17:00" }  // Fatima is agent
];

// Seed initial telemetry for user movement
const initialTelemetryLogs: TelemetryLog[] = [
  // Amara Adebayo (user-2) - Commuting from Unilag to Lekki Phase 1
  {
    id: "tel-1",
    userId: "user-2",
    latitude: 6.5157, // Unilag
    longitude: 3.3986,
    accuracyMeters: 10,
    batteryLevel: 94,
    networkState: "5G",
    recordedAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: "tel-2",
    userId: "user-2",
    latitude: 6.4851, // Third Mainland Bridge
    longitude: 3.4010,
    accuracyMeters: 25,
    batteryLevel: 90,
    networkState: "4G",
    recordedAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: "tel-3",
    userId: "user-2",
    latitude: 6.4520, // Ikoyi Bridge
    longitude: 3.4350,
    accuracyMeters: 15,
    batteryLevel: 87,
    networkState: "3G",
    recordedAt: new Date(Date.now() - 3600000 * 1).toISOString()
  },
  {
    id: "tel-4",
    userId: "user-2",
    latitude: 6.4359, // Lekki Phase 1 Entry
    longitude: 3.4475,
    accuracyMeters: 8,
    batteryLevel: 85,
    networkState: "EDGE",
    recordedAt: new Date().toISOString()
  },

  // Halogen Agent 01 (user-3)
  {
    id: "tel-5",
    userId: "user-3",
    latitude: 6.6018, // Ikeja
    longitude: 3.3515,
    accuracyMeters: 12,
    batteryLevel: 75,
    networkState: "4G",
    recordedAt: new Date().toISOString()
  },

  // Halogen Agent 02 (user-4)
  {
    id: "tel-6",
    userId: "user-4",
    latitude: 7.3775, // Ibadan Route
    longitude: 3.9470,
    accuracyMeters: 40,
    batteryLevel: 55,
    networkState: "EDGE",
    recordedAt: new Date().toISOString()
  }
];

// Active geofences
const initialGeofences: Geofence[] = [
  {
    id: "geo-1",
    orgId: "org-1",
    name: "University of Lagos Campus (Unilag)",
    centerLat: 6.5157,
    centerLng: 3.3986,
    radiusMeters: 800,
    isActive: true
  },
  {
    id: "geo-2",
    orgId: "org-1",
    name: "Lekki Residential Safe Zone",
    centerLat: 6.4359,
    centerLng: 3.4475,
    radiusMeters: 1200,
    isActive: true
  },
  {
    id: "geo-3",
    orgId: "org-2",
    name: "Ikeja Corporate HQ",
    centerLat: 6.6018,
    centerLng: 3.3515,
    radiusMeters: 500,
    isActive: true
  }
];

// Regional bulletins (Threat warning hotspots in Nigeria)
const initialBulletins: RegionalBulletin[] = [
  {
    id: "bull-1",
    headline: "Armed Robbery Warning - Lagos-Ibadan Expressway",
    threatLevel: 5,
    lat: 7.2150,
    lng: 3.8420,
    impactRadiusMeters: 2500,
    expiresAt: new Date(Date.now() + 3600000 * 12).toISOString()
  },
  {
    id: "bull-2",
    headline: "Active Rioting & Civil Unrest near Ojota Interchange",
    threatLevel: 4,
    lat: 6.5932,
    lng: 3.3765,
    impactRadiusMeters: 1500,
    expiresAt: new Date(Date.now() + 3600000 * 6).toISOString()
  },
  {
    id: "bull-3",
    headline: "Severe Gridlock & Fuel Queue Disruption - Lekki Phase 1 Expressway",
    threatLevel: 2,
    lat: 6.4380,
    lng: 3.4500,
    impactRadiusMeters: 800,
    expiresAt: new Date(Date.now() + 3600000 * 3).toISOString()
  }
];

// In-Memory Database variables
let users = [...INITIAL_USERS];
let organizations = [...INITIAL_ORGS];
let members = [...INITIAL_MEMBERS];
let telemetryLogs = [...initialTelemetryLogs];
let geofences = [...initialGeofences];
let bulletins = [...initialBulletins];
let securityAlerts: SecurityAlert[] = [];
let deadManTimers: DeadManTimer[] = [];
let massBroadcasts: { id: string; orgId: string; message: string; sentAt: string }[] = [];

// ==========================================
// BACKGROUND DEAD-MAN'S SWITCH CHECKER
// ==========================================
setInterval(() => {
  const now = new Date();
  deadManTimers.forEach(timer => {
    if (!timer.isDisarmed && new Date(timer.expiresAt) <= now) {
      // Check if alert already exists for this timer to prevent double trigger
      const existingAlert = securityAlerts.find(
        a => a.triggerUserId === timer.userId && a.alertType === "DEAD_MAN_SWITCH" && a.status === "ACTIVE"
      );
      
      if (!existingAlert) {
        // Automatically escalate!
        const triggerUser = users.find(u => u.id === timer.userId);
        const latestTelemetry = telemetryLogs
          .filter(log => log.userId === timer.userId)
          .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
          
        const newAlert: SecurityAlert = {
          id: `alert-deadman-${Date.now()}`,
          orgId: timer.orgId,
          triggerUserId: timer.userId,
          triggerUserName: triggerUser ? triggerUser.fullName : "Unknown Agent",
          alertType: "DEAD_MAN_SWITCH",
          status: "ESCALATED_TO_GSM", // It automatically bypasses on timeout!
          incidentLat: latestTelemetry ? latestTelemetry.latitude : 6.4359,
          incidentLng: latestTelemetry ? latestTelemetry.longitude : 3.4475,
          triggeredAt: now.toISOString()
        };
        securityAlerts.push(newAlert);
        console.log(`[ALERT TRIGGER] Dead-man timer ${timer.id} expired! Escalated to GSM/SMS fallback.`);
      }
    }
  });
}, 5000);

// ==========================================
// REST API ENDPOINTS
// ==========================================

// Get complete simulated state (used by Tactical Dashboard)
app.get("/api/state", (req, res) => {
  res.json({
    users,
    organizations,
    members,
    telemetryLogs,
    geofences,
    bulletins,
    securityAlerts,
    deadManTimers,
    massBroadcasts
  });
});

// Telemetry Ingestion Endpoint
// PRD: Strip HTTP bloat, supports tiny lightweight [Lat, Lng, Acc, Batt, Net] or standard JSON
app.post("/api/telemetry", (req, res) => {
  const { userId, payload } = req.body;
  
  if (!userId || !payload) {
    return res.status(400).json({ error: "Missing userId or payload" });
  }

  let latitude: number;
  let longitude: number;
  let accuracyMeters: number;
  let batteryLevel: number;
  let networkState: NetworkState;

  // Supports highly-compressed B2G/2G array representation: [Lat, Lng, Acc, Batt, Net]
  if (Array.isArray(payload)) {
    if (payload.length < 5) {
      return res.status(400).json({ error: "Invalid array payload format. Required: [Lat, Lng, Acc, Batt, Net]" });
    }
    latitude = Number(payload[0]);
    longitude = Number(payload[1]);
    accuracyMeters = Number(payload[2]);
    batteryLevel = Number(payload[3]);
    networkState = payload[4] as NetworkState;
  } else {
    // Normal JSON
    latitude = Number(payload.latitude);
    longitude = Number(payload.longitude);
    accuracyMeters = Number(payload.accuracyMeters);
    batteryLevel = Number(payload.batteryLevel);
    networkState = payload.networkState as NetworkState;
  }

  if (isNaN(latitude) || isNaN(longitude)) {
    return res.status(400).json({ error: "Latitude and Longitude must be numbers" });
  }

  const newLog: TelemetryLog = {
    id: `tel-ingest-${Date.now()}`,
    userId,
    latitude,
    longitude,
    accuracyMeters,
    batteryLevel,
    networkState,
    recordedAt: new Date().toISOString()
  };

  telemetryLogs.push(newLog);

  // Maintain logs size limit (keep last 100 for safety / memory management)
  if (telemetryLogs.length > 500) {
    telemetryLogs.shift();
  }

  // Find user's organization to evaluate geofences and alerts
  const userOrgMember = members.find(m => m.userId === userId);
  const userObj = users.find(u => u.id === userId);
  const userName = userObj ? userObj.fullName : "Unknown Node";

  let warningTriggered = false;
  let warningMessage = "";

  if (userOrgMember) {
    const orgId = userOrgMember.orgId;

    // Check Geofence breaches!
    const activeGeofences = geofences.filter(g => g.orgId === orgId && g.isActive);
    for (const geo of activeGeofences) {
      // Calculate distance between user and geofence center using Haversine
      const dist = getHaversineDistance(latitude, longitude, geo.centerLat, geo.centerLng);
      // Let's check if user was inside previously. For simplicity:
      // If user breaches (outside active zone, or inside dependent on definition), trigger alert.
      // In Sentinel, breaching means entering or exiting. Let's assume breaching the radius of Unilag/Lekki
      // triggers an alert if we're simulating a perimeter breach.
      if (dist > geo.radiusMeters) {
        // Simulated Breach! If no active alert exists, trigger one
        const activeBreachAlert = securityAlerts.find(
          a => a.triggerUserId === userId && a.alertType === "GEOFENCE_BREACH" && a.status === "ACTIVE"
        );
        if (!activeBreachAlert) {
          const newAlert: SecurityAlert = {
            id: `alert-geo-${Date.now()}`,
            orgId,
            triggerUserId: userId,
            triggerUserName: userName,
            alertType: "GEOFENCE_BREACH",
            status: "ACTIVE",
            incidentLat: latitude,
            incidentLng: longitude,
            triggeredAt: new Date().toISOString()
          };
          securityAlerts.push(newAlert);
          warningTriggered = true;
          warningMessage = `GEOFENCE BREACH: ${userName} left the designated safe zone: "${geo.name}"!`;
        }
      }
    }

    // Check if user is entering a high threat Bulletin Hotspot (Corridor Bulletin warning)
    for (const bull of bulletins) {
      const distToThreat = getHaversineDistance(latitude, longitude, bull.lat, bull.lng);
      if (distToThreat <= bull.impactRadiusMeters) {
        warningTriggered = true;
        warningMessage = `THREAT BULLETIN INTERSECTION: Entering threat hotspot: "${bull.headline}" (Threat Lvl: ${bull.threatLevel})! Audible warning triggered.`;
      }
    }
  }

  res.json({
    status: "success",
    processedLog: newLog,
    alertActive: warningTriggered,
    message: warningMessage
  });
});

// Trigger an Emergency Alert
app.post("/api/alerts", (req, res) => {
  const { userId, alertType, latitude, longitude, ambientAudioUrl } = req.body;
  
  if (!userId || !alertType) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const userObj = users.find(u => u.id === userId);
  const userOrgMember = members.find(m => m.userId === userId);
  
  if (!userOrgMember) {
    return res.status(400).json({ error: "User is not mapped to an organization" });
  }

  const newAlert: SecurityAlert = {
    id: `alert-${Date.now()}`,
    orgId: userOrgMember.orgId,
    triggerUserId: userId,
    triggerUserName: userObj ? userObj.fullName : "Unknown Dependent",
    alertType: alertType as AlertType,
    status: alertType === "DURESS_PIN" ? "ACTIVE" : "ACTIVE", // Duress starts active & silent
    incidentLat: latitude,
    incidentLng: longitude,
    ambientAudioUrl,
    triggeredAt: new Date().toISOString()
  };

  securityAlerts.push(newAlert);
  console.log(`[ALERT ACTIVATED] ${newAlert.alertType} triggered by ${newAlert.triggerUserName}`);

  res.json({ status: "success", alert: newAlert });
});

// Resolve an active alert
app.post("/api/alerts/resolve", (req, res) => {
  const { alertId, resolvedByUserId, status } = req.body;

  if (!alertId || !resolvedByUserId) {
    return res.status(400).json({ error: "Missing alertId or resolvedByUserId" });
  }

  const alertIdx = securityAlerts.findIndex(a => a.id === alertId);
  if (alertIdx === -1) {
    return res.status(404).json({ error: "Alert not found" });
  }

  securityAlerts[alertIdx].status = (status as AlertStatus) || "RESOLVED";
  securityAlerts[alertIdx].resolvedAt = new Date().toISOString();
  securityAlerts[alertIdx].resolvedBy = resolvedByUserId;

  res.json({ status: "success", alert: securityAlerts[alertIdx] });
});

// Create Geofence
app.post("/api/geofences", (req, res) => {
  const { orgId, name, centerLat, centerLng, radiusMeters } = req.body;

  if (!orgId || !name || !centerLat || !centerLng || !radiusMeters) {
    return res.status(400).json({ error: "Missing geofence details" });
  }

  const newGeo: Geofence = {
    id: `geo-${Date.now()}`,
    orgId,
    name,
    centerLat: Number(centerLat),
    centerLng: Number(centerLng),
    radiusMeters: Number(radiusMeters),
    isActive: true
  };

  geofences.push(newGeo);
  res.json({ status: "success", geofence: newGeo });
});

// Toggle or Delete Geofence
app.post("/api/geofences/delete", (req, res) => {
  const { geofenceId } = req.body;
  geofences = geofences.filter(g => g.id !== geofenceId);
  res.json({ status: "success" });
});

// Create Corridor Bulletin
app.post("/api/bulletins", (req, res) => {
  const { headline, threatLevel, lat, lng, impactRadiusMeters } = req.body;

  if (!headline || !threatLevel || !lat || !lng || !impactRadiusMeters) {
    return res.status(400).json({ error: "Missing threat bulletin details" });
  }

  const newBull: RegionalBulletin = {
    id: `bull-${Date.now()}`,
    headline,
    threatLevel: Number(threatLevel),
    lat: Number(lat),
    lng: Number(lng),
    impactRadiusMeters: Number(impactRadiusMeters),
    expiresAt: new Date(Date.now() + 3600000 * 8).toISOString() // default 8 hours expiry
  };

  bulletins.push(newBull);
  res.json({ status: "success", bulletin: newBull });
});

// Initialize Dead-Man's Switch
app.post("/api/deadman/initiate", (req, res) => {
  const { userId, destinationDesc, durationSeconds } = req.body;

  if (!userId || !durationSeconds) {
    return res.status(400).json({ error: "Missing userId or duration" });
  }

  const userOrgMember = members.find(m => m.userId === userId);
  if (!userOrgMember) {
    return res.status(400).json({ error: "User is not mapped to an organization" });
  }

  // Deactivate any existing active dead-man switches for this user
  deadManTimers = deadManTimers.map(t => {
    if (t.userId === userId && !t.isDisarmed) {
      return { ...t, isDisarmed: true };
    }
    return t;
  });

  const expiresAt = new Date(Date.now() + Number(durationSeconds) * 1000).toISOString();
  const newTimer: DeadManTimer = {
    id: `timer-${Date.now()}`,
    userId,
    orgId: userOrgMember.orgId,
    destinationDesc: destinationDesc || "Trip underway",
    expiresAt,
    isDisarmed: false,
    createdAt: new Date().toISOString()
  };

  deadManTimers.push(newTimer);
  console.log(`[DEADMAN INITIATED] User ${userId} set timer for ${durationSeconds}s. Destination: ${destinationDesc}`);

  res.json({ status: "success", timer: newTimer });
});

// Disarm Dead-Man's Switch
app.post("/api/deadman/disarm", (req, res) => {
  const { userId, pin } = req.body;

  if (!userId || !pin) {
    return res.status(400).json({ error: "Missing userId or pin" });
  }

  const userObj = users.find(u => u.id === userId);
  if (!userObj) {
    return res.status(404).json({ error: "User not found" });
  }

  // Check pin matches Master PIN
  if (userObj.masterPin !== pin) {
    return res.status(401).json({ error: "INCORRECT_PIN", message: "Master PIN is incorrect." });
  }

  // Find active timers for this user and disarm them
  let disarmedCount = 0;
  deadManTimers = deadManTimers.map(t => {
    if (t.userId === userId && !t.isDisarmed) {
      disarmedCount++;
      return { ...t, isDisarmed: true };
    }
    return t;
  });

  // Also if a dead man switch alert is active, resolve it automatically
  const activeAlerts = securityAlerts.filter(a => a.triggerUserId === userId && a.alertType === "DEAD_MAN_SWITCH" && a.status !== "RESOLVED");
  activeAlerts.forEach(alert => {
    alert.status = "RESOLVED";
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedBy = userId;
  });

  res.json({ 
    status: "success", 
    message: `Disarmed ${disarmedCount} active timer(s). Security alerts resolved.` 
  });
});

// Dispatcher B2B Mass Broadcast
app.post("/api/broadcast", (req, res) => {
  const { orgId, message } = req.body;

  if (!orgId || !message) {
    return res.status(400).json({ error: "Missing organization ID or message" });
  }

  const newBroadcast = {
    id: `broad-${Date.now()}`,
    orgId,
    message,
    sentAt: new Date().toISOString()
  };

  massBroadcasts.push(newBroadcast);
  console.log(`[MASS BROADCAST SENT] Org ${orgId}: "${message}"`);

  res.json({ status: "success", broadcast: newBroadcast });
});


// Helper: Haversine distance formula to compute distance in meters
function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in meters
}


// ==========================================
// INTEGRATING VITE MIDDLEWARE OR STATIC FILES
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SENTINEL BACKEND] Running on port http://localhost:${PORT}`);
  });
}

startServer();
