'use client';

import { useQuery } from '@tanstack/react-query';

import { HotspotMap } from '@/components/hotspot-map';
import { fetchHotspots } from '@/lib/api';

export default function MapPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['hotspots', 0.01],
    queryFn: () => fetchHotspots(0.01),
  });

  const totalIncidents =
    data?.features.reduce((sum, feature) => sum + feature.properties.count, 0) ?? 0;
  const clusterCount = data?.features.length ?? 0;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Hotspot map
        </h1>
        <p className="text-sm text-slate-600">
          Incidents aggregated by PostGIS into grid cells of roughly 1 km. Click
          a circle to see its count.
        </p>
      </header>

      <HotspotMap data={data} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
        {isLoading && <span>Loading hotspots&hellip;</span>}
        {isError && (
          <span className="text-red-700">
            Could not load hotspots: {(error as Error)?.message ?? 'unknown error'}.
          </span>
        )}
        {!isLoading && !isError && (
          <>
            <span>
              <strong className="text-slate-900">{clusterCount}</strong> clusters
            </span>
            <span>
              <strong className="text-slate-900">{totalIncidents}</strong> incidents
            </span>
            <span className="text-slate-400">All synthetic.</span>
          </>
        )}
      </div>
    </div>
  );
}
