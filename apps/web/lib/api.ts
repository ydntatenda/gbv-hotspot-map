import { API_URL } from './constants';
import type {
  HotspotCollection,
  IncidentCreated,
  IncidentType,
  NearbyResource,
} from './types';

export interface CreateIncidentPayload {
  incident_type: IncidentType;
  description: string;
  latitude: number;
  longitude: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const detail = await safeReadError(response);
    throw new Error(detail ?? `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function safeReadError(response: Response): Promise<string | null> {
  try {
    const body = await response.json();
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
    if (Array.isArray(body?.detail) && body.detail.length > 0) {
      const first = body.detail[0];
      if (typeof first?.msg === 'string') {
        return first.msg;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function createIncident(
  payload: CreateIncidentPayload,
): Promise<IncidentCreated> {
  return request<IncidentCreated>('/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchHotspots(precision = 0.01): Promise<HotspotCollection> {
  const params = new URLSearchParams({ precision: String(precision) });
  return request<HotspotCollection>(`/incidents/hotspots?${params.toString()}`);
}

export function fetchNearbyResources(
  lat: number,
  lng: number,
  limit = 20,
): Promise<NearbyResource[]> {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    limit: String(limit),
  });
  return request<NearbyResource[]>(`/resources?${params.toString()}`);
}
