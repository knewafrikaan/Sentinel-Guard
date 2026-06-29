export type OrgType = 'B2C_FAMILY' | 'B2B_SCHOOL' | 'B2B_ENTERPRISE';
export type MemberRole = 'SUPER_ADMIN' | 'DISPATCHER_PROTECTOR' | 'AGENT_DEPENDENT';
export type AlertType = 'PANIC_BUTTON' | 'DURESS_PIN' | 'DEAD_MAN_SWITCH' | 'GEOFENCE_BREACH';
export type AlertStatus = 'ACTIVE' | 'ESCALATED_TO_GSM' | 'RESOLVED' | 'FALSE_ALARM';
export type NetworkState = '5G' | '4G' | '3G' | 'EDGE' | 'OFFLINE' | 'SMS_FALLBACK';

export interface User {
  id: string;
  fullName: string;
  phoneNumber: string;
  masterPin: string;
  duressPin: string;
  deviceFcmToken?: string;
}

export interface Organization {
  id: string;
  name: string;
  orgType: OrgType;
  isPremium: boolean;
  gsmCallCredits: number;
}

export interface OrganizationMember {
  orgId: string;
  userId: string;
  role: MemberRole;
  trackStartTime?: string; // HH:MM
  trackEndTime?: string; // HH:MM
}

export interface Geofence {
  id: string;
  orgId: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  isActive: boolean;
}

export interface RegionalBulletin {
  id: string;
  headline: string;
  threatLevel: number; // 1 to 5
  lat: number;
  lng: number;
  impactRadiusMeters: number;
  expiresAt: string;
}

export interface TelemetryLog {
  id: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  batteryLevel: number;
  networkState: NetworkState;
  recordedAt: string;
}

export interface SecurityAlert {
  id: string;
  orgId: string;
  triggerUserId: string;
  triggerUserName: string;
  alertType: AlertType;
  status: AlertStatus;
  incidentLat?: number;
  incidentLng?: number;
  ambientAudioUrl?: string;
  triggeredAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface DeadManTimer {
  id: string;
  userId: string;
  orgId: string;
  destinationDesc: string;
  expiresAt: string;
  isDisarmed: boolean;
  createdAt: string;
}
