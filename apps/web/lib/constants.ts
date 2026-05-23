import type { IncidentType, ServiceType } from './types';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8001';

export const DEFAULT_CENTER: { lat: number; lng: number } = {
  lat: -17.825,
  lng: 31.04,
};

export const MAP_BOUNDS: [[number, number], [number, number]] = [
  [30.85, -17.98],
  [31.25, -17.65],
];

export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  physical_assault: 'Physical assault',
  sexual_assault: 'Sexual assault',
  harassment: 'Harassment',
  stalking: 'Stalking',
  domestic_violence: 'Domestic violence',
  threat: 'Threat',
  other: 'Other',
};

export const INCIDENT_TYPES: IncidentType[] = [
  'harassment',
  'threat',
  'stalking',
  'physical_assault',
  'sexual_assault',
  'domestic_violence',
  'other',
];

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  shelter: 'Shelter',
  clinic: 'Clinic',
  helpline: 'Helpline',
  legal: 'Legal',
};
