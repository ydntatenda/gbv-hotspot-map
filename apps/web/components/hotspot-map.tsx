'use client';

import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import { useEffect, useRef } from 'react';

import { DEFAULT_CENTER, MAP_BOUNDS } from '@/lib/constants';
import { OSM_STYLE } from '@/lib/map-style';
import type { HotspotCollection } from '@/lib/types';

const EMPTY_COLLECTION: HotspotCollection = {
  type: 'FeatureCollection',
  features: [],
};

interface HotspotMapProps {
  data: HotspotCollection | undefined;
}

export function HotspotMap({ data }: HotspotMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: [DEFAULT_CENTER.lng, DEFAULT_CENTER.lat],
      zoom: 11,
      maxBounds: MAP_BOUNDS,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('hotspots', {
        type: 'geojson',
        data: EMPTY_COLLECTION,
      });

      map.addLayer({
        id: 'hotspots-circles',
        type: 'circle',
        source: 'hotspots',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['get', 'count'],
            1, 8,
            5, 14,
            15, 22,
            40, 34,
          ],
          'circle-color': '#1e3a8a',
          'circle-opacity': 0.55,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#1e293b',
        },
      });

      map.on('click', 'hotspots-circles', (event) => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;
        const [lng, lat] = feature.geometry.coordinates as [number, number];
        const count = (feature.properties as { count?: number } | null)?.count ?? 0;
        const label = count === 1 ? 'incident' : 'incidents';
        new maplibregl.Popup({ closeButton: true, offset: 12 })
          .setLngLat([lng, lat])
          .setHTML(
            `<div style="font: 12px ui-sans-serif, system-ui, sans-serif; color: #0f172a; padding: 2px 4px;"><strong>${count}</strong> ${label}</div>`,
          )
          .addTo(map);
      });

      map.on('mouseenter', 'hotspots-circles', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'hotspots-circles', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const source = map.getSource('hotspots') as
        | maplibregl.GeoJSONSource
        | undefined;
      if (source) {
        source.setData(data ?? EMPTY_COLLECTION);
      }
    };
    if (map.isStyleLoaded()) {
      apply();
    } else {
      map.once('load', apply);
    }
  }, [data]);

  return <div ref={containerRef} className="h-[560px] w-full rounded-lg border border-slate-200 bg-white" />;
}
