export type IncidentType =
  | 'physical_assault'
  | 'sexual_assault'
  | 'harassment'
  | 'stalking'
  | 'domestic_violence'
  | 'threat'
  | 'other';

export type IncidentStatus = 'submitted' | 'reviewed' | 'archived';

export type ServiceType = 'shelter' | 'clinic' | 'helpline' | 'legal';

export interface IncidentCreated {
  reporter_reference: string;
  status: IncidentStatus;
  created_at: string;
}

export interface HotspotFeature {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { count: number };
}

export interface HotspotCollection {
  type: 'FeatureCollection';
  features: HotspotFeature[];
}

export interface NearbyResource {
  id: string;
  name: string;
  service_type: ServiceType;
  phone: string | null;
  notes: string | null;
  latitude: number;
  longitude: number;
  distance_meters: number;
}
