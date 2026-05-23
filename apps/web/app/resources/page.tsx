'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { fetchNearbyResources } from '@/lib/api';
import { DEFAULT_CENTER, SERVICE_TYPE_LABELS } from '@/lib/constants';
import type { NearbyResource, ServiceType } from '@/lib/types';

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

const SERVICE_TYPE_ORDER: ServiceType[] = ['shelter', 'clinic', 'helpline', 'legal'];

export default function ResourcesPage() {
  const [origin, setOrigin] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [geoError, setGeoError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['resources', origin.lat, origin.lng],
    queryFn: () => fetchNearbyResources(origin.lat, origin.lng, 20),
  });

  const requestGeolocation = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => {
        setGeoError(err.message);
      },
      { timeout: 8000 },
    );
  };

  const grouped: Record<ServiceType, NearbyResource[]> = {
    shelter: [],
    clinic: [],
    helpline: [],
    legal: [],
  };
  for (const resource of data ?? []) {
    grouped[resource.service_type].push(resource);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Support resources
        </h1>
        <p className="text-sm text-slate-600">
          Synthetic services sorted by distance from a chosen location. The
          full list is always shown; the LLM classifier never affects what
          appears here.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm">
        <span className="text-slate-600">
          Origin: <span className="font-mono text-slate-900">{origin.lat.toFixed(4)}, {origin.lng.toFixed(4)}</span>
        </span>
        <button
          type="button"
          onClick={requestGeolocation}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Use my location
        </button>
        <button
          type="button"
          onClick={() => setOrigin(DEFAULT_CENTER)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Reset
        </button>
        {geoError && (
          <span className="text-xs text-red-700">{geoError}</span>
        )}
      </div>

      {isLoading && <p className="text-sm text-slate-600">Loading resources&hellip;</p>}
      {isError && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not load resources: {(error as Error)?.message ?? 'unknown error'}.
        </p>
      )}

      {!isLoading && !isError && (
        <div className="space-y-8">
          {SERVICE_TYPE_ORDER.map((type) => {
            const items = grouped[type];
            if (items.length === 0) return null;
            return (
              <section key={type} className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  {SERVICE_TYPE_LABELS[type]}
                </h2>
                <ul className="space-y-2">
                  {items.map((resource) => (
                    <li
                      key={resource.id}
                      className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-medium text-slate-900">
                          {resource.name}
                        </div>
                        {resource.notes && (
                          <div className="text-xs text-slate-600">{resource.notes}</div>
                        )}
                        {resource.phone && (
                          <div className="font-mono text-xs text-slate-700">
                            {resource.phone}
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 sm:text-right">
                        {formatDistance(resource.distance_meters)}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
