import { useEffect, useRef, useState } from 'react';
import { MapPin, AlertTriangle } from 'lucide-react';
import {
  STATUS_COLORS,
  THANE_CENTER,
  type Complaint,
  type QrAsset,
  type TankerDelivery,
  type Ward,
  type WaterTanker,
} from '@ts360/shared';
import {
  GOOGLE_MAPS_API_KEY,
  GOOGLE_MAPS_MAP_ID,
  loadGoogleMaps,
  onGoogleMapsAuthFailure,
  type GoogleMapsLibraries,
} from '../lib/googleMaps';

const WARD_PALETTE = ['#2563EB', '#0E7490', '#7C3AED', '#059669', '#D97706', '#0F2D52', '#DB2777', '#4F46E5', '#EA580C'];

const CIVIC_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'simplified' }] },
  { featureType: 'water', elementType: 'geometry.fill', stylers: [{ color: '#cbdce8' }] },
  { featureType: 'landscape.natural', elementType: 'geometry.fill', stylers: [{ color: '#edf2f0' }] },
];

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function circleRingPath(lat: number, lng: number, radiusMeters: number, steps = 48): google.maps.LatLngLiteral[] {
  const earthRadius = 6378137;
  const dLat = (radiusMeters / earthRadius) * (180 / Math.PI);
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  const pts: google.maps.LatLngLiteral[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * 2 * Math.PI;
    pts.push({ lat: lat + dLat * Math.sin(theta), lng: lng + dLng * Math.cos(theta) });
  }
  return pts;
}

function toLatLng(lat: number | string, lng: number | string): google.maps.LatLngLiteral {
  return { lat: Number(lat), lng: Number(lng) };
}

export interface Hotspot {
  id: string;
  center_lat: number;
  center_lng: number;
  radius_m: number;
  count: number;
  breached_count: number;
  dominant_category: string;
  ward_name: string;
  severity: string;
}

export interface StaffPin {
  id: number;
  full_name: string;
  designation?: string | null;
  last_lat?: number | null;
  last_lng?: number | null;
  is_on_duty?: number | boolean;
  ward_name?: string | null;
}

interface ThaneMapProps {
  height?: string;
  center?: [number, number];
  zoom?: number;
  wards?: Ward[];
  showWards?: boolean;
  complaints?: Complaint[];
  hotspots?: Hotspot[];
  showHotspots?: boolean;
  showHeat?: boolean;
  tankers?: WaterTanker[];
  deliveries?: TankerDelivery[];
  staff?: StaffPin[];
  qrAssets?: QrAsset[];
  pickLocation?: { lat: number; lng: number } | null;
  onPickLocation?: (lat: number, lng: number) => void;
  onSelectComplaint?: (c: Complaint) => void;
  onSelectWard?: (w: Ward) => void;
  selectedWardId?: number | null;
  className?: string;
}

type OverlayHandle = { setMap: (map: google.maps.Map | null) => void };

export function ThaneMap({
  height = '420px',
  center = [THANE_CENTER.lat, THANE_CENTER.lng],
  zoom = THANE_CENTER.zoom,
  wards = [],
  showWards = true,
  complaints = [],
  hotspots = [],
  showHotspots = false,
  showHeat = false,
  tankers = [],
  deliveries = [],
  staff = [],
  qrAssets = [],
  pickLocation = null,
  onPickLocation,
  onSelectComplaint,
  onSelectWard,
  selectedWardId = null,
  className = '',
}: ThaneMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const libsRef = useRef<GoogleMapsLibraries | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const overlaysRef = useRef<OverlayHandle[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<'MISSING_KEY' | 'AUTH_FAILURE' | 'LOAD_ERROR' | null>(
    GOOGLE_MAPS_API_KEY ? null : 'MISSING_KEY'
  );
  const [hoveredWard, setHoveredWard] = useState<string | null>(null);

  const pickCbRef = useRef(onPickLocation);
  pickCbRef.current = onPickLocation;
  const selectComplaintCbRef = useRef(onSelectComplaint);
  selectComplaintCbRef.current = onSelectComplaint;
  const selectWardCbRef = useRef(onSelectWard);
  selectWardCbRef.current = onSelectWard;

  const centerLat = Number(center[0]);
  const centerLng = Number(center[1]);

  // Initialize Google Map once
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setMapError('MISSING_KEY');
      return;
    }

    let cancelled = false;
    const unsubAuth = onGoogleMapsAuthFailure(() => {
      if (!cancelled) setMapError('AUTH_FAILURE');
    });

    loadGoogleMaps()
      .then((libs) => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        libsRef.current = libs;

        const map = new libs.maps.Map(containerRef.current, {
          center: { lat: centerLat, lng: centerLng },
          zoom,
          mapTypeControl: true,
          mapTypeControlOptions: {
            position: libs.core.ControlPosition.TOP_RIGHT,
            style: libs.maps.MapTypeControlStyle.HORIZONTAL_BAR,
          },
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: 'greedy',
          ...(GOOGLE_MAPS_MAP_ID ? { mapId: GOOGLE_MAPS_MAP_ID } : { styles: CIVIC_MAP_STYLES }),
        });

        infoWindowRef.current = new libs.maps.InfoWindow();

        map.addListener('click', (e: google.maps.MapMouseEvent) => {
          infoWindowRef.current?.close();
          if (pickCbRef.current && e.latLng) {
            pickCbRef.current(Number(e.latLng.lat().toFixed(6)), Number(e.latLng.lng().toFixed(6)));
          }
        });

        mapRef.current = map;
        setMapError(null);
        setMapReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.message === 'MISSING_KEY') setMapError('MISSING_KEY');
        else if (err?.message === 'AUTH_FAILURE') setMapError('AUTH_FAILURE');
        else setMapError('LOAD_ERROR');
      });

    return () => {
      cancelled = true;
      unsubAuth();
      infoWindowRef.current?.close();
      infoWindowRef.current = null;
      overlaysRef.current.forEach((o) => {
        if (window.google?.maps?.event) {
          window.google.maps.event.clearInstanceListeners(o);
        }
        o.setMap(null);
      });
      overlaysRef.current = [];
      if (mapRef.current && window.google?.maps?.event) {
        window.google.maps.event.clearInstanceListeners(mapRef.current);
      }
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Sync center/zoom prop changes (e.g., switching complaint in drawer)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || Number.isNaN(centerLat) || Number.isNaN(centerLng)) return;
    map.setCenter({ lat: centerLat, lng: centerLng });
    map.setZoom(zoom);
  }, [centerLat, centerLng, zoom, mapReady]);

  // Render overlays
  useEffect(() => {
    const map = mapRef.current;
    const libs = libsRef.current;
    const infoWindow = infoWindowRef.current;
    if (!map || !libs || !infoWindow || !mapReady) return;

    // Clear prior overlays
    overlaysRef.current.forEach((o) => {
      libs.core.event.clearInstanceListeners(o);
      o.setMap(null);
    });
    overlaysRef.current = [];
    const created: OverlayHandle[] = [];

    const openInfo = (html: string, anchorOrPos: google.maps.Marker | google.maps.LatLngLiteral) => {
      infoWindow.setContent(html);
      if ('lat' in anchorOrPos && 'lng' in anchorOrPos) {
        infoWindow.setPosition(anchorOrPos);
        infoWindow.open({ map });
      } else {
        infoWindow.open({ map, anchor: anchorOrPos });
      }
    };

    const dashSymbol: google.maps.Symbol = {
      path: 'M 0,-1 0,1',
      strokeOpacity: 0.9,
      scale: 2.5,
    };

    // 1. Ward GeoJSON polygons
    if (!showWards) setHoveredWard(null);
    if (showWards && wards.length) {
      wards.forEach((w, idx) => {
        if (!w.geojson?.coordinates?.[0]) return;
        const paths = w.geojson.coordinates[0].map(([lng, lat]) => ({ lat: Number(lat), lng: Number(lng) }));
        const isSel = selectedWardId === w.id;
        const color = WARD_PALETTE[idx % WARD_PALETTE.length];
        const poly = new libs.maps.Polygon({
          paths,
          strokeColor: isSel ? '#D95D16' : color,
          strokeWeight: isSel ? 3 : 1.5,
          strokeOpacity: isSel ? 0.95 : 0.65,
          fillColor: color,
          fillOpacity: isSel ? 0.22 : 0.08,
          zIndex: isSel ? 2 : 1,
          map,
        });

        poly.addListener('mouseover', () => {
          setHoveredWard(`${w.code} · ${w.name_en}`);
          poly.setOptions({ fillOpacity: isSel ? 0.28 : 0.16 });
        });
        poly.addListener('mouseout', () => {
          setHoveredWard((cur) => (cur === `${w.code} · ${w.name_en}` ? null : cur));
          poly.setOptions({ fillOpacity: isSel ? 0.22 : 0.08 });
        });
        poly.addListener('click', (ev: google.maps.PolyMouseEvent) => {
          infoWindow.close();
          if (pickCbRef.current && ev.latLng) {
            pickCbRef.current(Number(ev.latLng.lat().toFixed(6)), Number(ev.latLng.lng().toFixed(6)));
          } else if (selectWardCbRef.current) {
            selectWardCbRef.current(w);
          }
        });
        created.push(poly);
      });
    }

    // 2. Heat density overlay circles
    if (showHeat && complaints.length) {
      complaints.forEach((c) => {
        const isBreach = Boolean(c.sla_breached);
        const circle = new libs.maps.Circle({
          center: toLatLng(c.lat, c.lng),
          radius: isBreach ? 420 : 280,
          strokeWeight: 0,
          fillColor: isBreach ? '#DC2626' : '#EA580C',
          fillOpacity: isBreach ? 0.24 : 0.14,
          clickable: false,
          zIndex: 3,
          map,
        });
        created.push(circle);
      });
    }

    // 3. Hotspot clusters
    if (showHotspots && hotspots.length) {
      hotspots.forEach((h) => {
        const col = h.severity === 'CRITICAL' ? '#B91C1C' : h.severity === 'HIGH' ? '#EA580C' : '#D97706';
        const pos = toLatLng(h.center_lat, h.center_lng);
        const fillCircle = new libs.maps.Circle({
          center: pos,
          radius: Number(h.radius_m),
          strokeWeight: 0,
          fillColor: col,
          fillOpacity: 0.16,
          zIndex: 4,
          map,
        });
        const dashedRing = new libs.maps.Polyline({
          path: circleRingPath(pos.lat, pos.lng, Number(h.radius_m)),
          strokeOpacity: 0,
          strokeColor: col,
          icons: [{ icon: { ...dashSymbol, strokeColor: col, scale: 2.2 }, offset: '0', repeat: '11px' }],
          clickable: false,
          zIndex: 5,
          map,
        });
        fillCircle.addListener('click', () => {
          openInfo(
            `<div style="font-size:12px;min-width:170px;line-height:1.45;color:#0f172a">
              <strong style="color:${col}">Hotspot ${escapeHtml(h.id)} (${escapeHtml(h.severity)})</strong><br/>
              ${escapeHtml(h.ward_name)}<br/>
              <b>${escapeHtml(h.count)}</b> open complaints (${escapeHtml(h.breached_count)} SLA breached)<br/>
              Dominant: ${escapeHtml(h.dominant_category)}
            </div>`,
            pos
          );
        });
        created.push(fillCircle, dashedRing);
      });
    }

    // 4. Complaints
    complaints.forEach((c) => {
      const st = STATUS_COLORS[c.status] || STATUS_COLORS.SUBMITTED;
      const isBreach = Boolean(c.sla_breached) && !['RESOLVED', 'CLOSED'].includes(c.status);
      const marker = new libs.marker.Marker({
        position: toLatLng(c.lat, c.lng),
        title: `${c.ticket_no} — ${c.title}`,
        icon: {
          path: libs.core.SymbolPath.CIRCLE,
          scale: isBreach ? 8.5 : 6.5,
          fillColor: isBreach ? '#DC2626' : st.hex,
          fillOpacity: 0.95,
          strokeColor: '#FFFFFF',
          strokeWeight: 2,
        },
        zIndex: isBreach ? 12 : 10,
        map,
      });
      marker.addListener('click', () => {
        openInfo(
          `<div style="font-size:12px;min-width:200px;line-height:1.45;color:#0f172a">
            <div style="font-weight:700;color:#0F2D52">${escapeHtml(c.ticket_no)} ${isBreach ? '<span style="color:#DC2626">● SLA</span>' : ''}</div>
            <div style="font-weight:600;margin-top:2px">${escapeHtml(c.title)}</div>
            <div style="color:#475569;font-size:11px;margin-top:2px">${escapeHtml(c.ward_name_en || '')} · ${escapeHtml(c.category_code)}</div>
            <div style="font-size:11px;margin-top:4px">Status: <b>${escapeHtml(c.status)}</b> · Priority: <b>${escapeHtml(c.priority)}</b></div>
          </div>`,
          marker
        );
        if (selectComplaintCbRef.current) selectComplaintCbRef.current(c);
      });
      created.push(marker);
    });

    // 5. QR Assets
    qrAssets.forEach((a) => {
      const qrSvg = svgDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#0F2D52" stroke="#FFFFFF" stroke-width="2"/>
          <text x="12" y="15.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="800" fill="#FFFFFF">QR</text>
        </svg>`
      );
      const marker = new libs.marker.Marker({
        position: toLatLng(a.lat, a.lng),
        title: a.label,
        icon: {
          url: qrSvg,
          scaledSize: new libs.core.Size(22, 22),
          anchor: new libs.core.Point(11, 11),
        },
        zIndex: 8,
        map,
      });
      marker.addListener('click', () => {
        openInfo(
          `<div style="font-size:12px;line-height:1.45;color:#0f172a">
            <b>${escapeHtml(a.label)}</b><br/>
            <code style="font-size:10px;background:#f1f5f9;padding:1px 4px;border-radius:3px">${escapeHtml(a.qr_code)}</code><br/>
            ${escapeHtml(a.address)}
          </div>`,
          marker
        );
      });
      created.push(marker);
    });

    // 6. Water Tankers & delivery routes
    deliveries.forEach((d) => {
      if (['IN_TRANSIT', 'DISPATCHED'].includes(d.status)) {
        const destPos = toLatLng(d.dest_lat, d.dest_lng);
        const destMarker = new libs.marker.Marker({
          position: destPos,
          title: `Drop: ${d.society_or_area}`,
          icon: {
            path: libs.core.SymbolPath.CIRCLE,
            scale: 6.5,
            fillColor: '#0E7490',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2.5,
          },
          zIndex: 14,
          map,
        });
        destMarker.addListener('click', () => {
          openInfo(
            `<div style="font-size:12px;line-height:1.45;color:#0f172a">
              <b>Drop: ${escapeHtml(d.society_or_area)}</b><br/>
              ${escapeHtml(d.request_code)} · ${escapeHtml(d.quantity_liters)}L<br/>
              ETA: ~${escapeHtml(d.eta_minutes ?? '--')} min
            </div>`,
            destMarker
          );
        });
        created.push(destMarker);

        const tanker = tankers.find((t) => t.id === d.tanker_id);
        if (tanker) {
          const line = new libs.maps.Polyline({
            path: [toLatLng(tanker.current_lat, tanker.current_lng), destPos],
            strokeOpacity: 0,
            icons: [{ icon: { ...dashSymbol, strokeColor: '#0E7490', scale: 2.5 }, offset: '0', repeat: '12px' }],
            clickable: false,
            zIndex: 9,
            map,
          });
          created.push(line);
        }
      }
    });

    tankers.forEach((t) => {
      const active = ['IN_TRANSIT', 'DISPATCHED'].includes(t.status);
      const bg = active ? '#0E7490' : '#475569';
      const label = escapeHtml(t.vehicle_no.slice(-4));
      const tankerSvg = svgDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="58" height="24" viewBox="0 0 58 24">
          <rect x="1.5" y="1.5" width="55" height="21" rx="10.5" fill="${bg}" stroke="#FFFFFF" stroke-width="2"/>
          <path d="M13 6.5C13 6.5 9.5 10.7 9.5 13.1a3.5 3.5 0 0 0 7 0C16.5 10.7 13 6.5 13 6.5z" fill="#BAE6FD"/>
          <text x="35" y="15.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="#FFFFFF">${label}</text>
        </svg>`
      );
      const marker = new libs.marker.Marker({
        position: toLatLng(t.current_lat, t.current_lng),
        title: `${t.vehicle_no} (${t.status})`,
        icon: {
          url: tankerSvg,
          scaledSize: new libs.core.Size(56, 23),
          anchor: new libs.core.Point(28, 11.5),
        },
        zIndex: 16,
        map,
      });
      marker.addListener('click', () => {
        openInfo(
          `<div style="font-size:12px;line-height:1.45;color:#0f172a">
            <b>${escapeHtml(t.vehicle_no)}</b> (${escapeHtml(t.capacity_liters)}L)<br/>
            Driver: ${escapeHtml(t.driver_name)}<br/>
            Status: <b>${escapeHtml(t.status)}</b> · ${escapeHtml(t.speed_kmph)} km/h<br/>
            Station: ${escapeHtml(t.filling_station)}
          </div>`,
          marker
        );
      });
      created.push(marker);
    });

    // 7. Field Staff live GPS pins
    staff.forEach((s) => {
      if (s.last_lat == null || s.last_lng == null) return;
      const initial = escapeHtml((s.full_name || 'S').charAt(0).toUpperCase());
      const staffSvg = svgDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="#047857" stroke="#FFFFFF" stroke-width="2"/>
          <text x="12" y="15.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="800" fill="#FFFFFF">${initial}</text>
        </svg>`
      );
      const marker = new libs.marker.Marker({
        position: toLatLng(s.last_lat, s.last_lng),
        title: s.full_name,
        icon: {
          url: staffSvg,
          scaledSize: new libs.core.Size(22, 22),
          anchor: new libs.core.Point(11, 11),
        },
        zIndex: 13,
        map,
      });
      marker.addListener('click', () => {
        openInfo(
          `<div style="font-size:12px;line-height:1.45;color:#0f172a">
            <b>${escapeHtml(s.full_name)}</b><br/>
            ${escapeHtml(s.designation || 'Field Staff')}<br/>
            ${escapeHtml(s.ward_name || '')}
          </div>`,
          marker
        );
      });
      created.push(marker);
    });

    // 8. Picker marker (draggable)
    if (pickLocation) {
      const pinSvg = svgDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
          <path d="M16 2C8.8 2 3 7.8 3 15c0 9.6 13 22.5 13 22.5S29 24.6 29 15C29 7.8 23.2 2 16 2z" fill="#D95D16" stroke="#FFFFFF" stroke-width="2.5"/>
          <circle cx="16" cy="15" r="4.5" fill="#FFFFFF"/>
        </svg>`
      );
      const pin = new libs.marker.Marker({
        position: toLatLng(pickLocation.lat, pickLocation.lng),
        draggable: Boolean(pickCbRef.current),
        title: 'Selected GPS location',
        icon: {
          url: pinSvg,
          scaledSize: new libs.core.Size(30, 38),
          anchor: new libs.core.Point(15, 36),
        },
        zIndex: 20,
        map,
      });
      if (pickCbRef.current) {
        pin.addListener('dragend', (ev: google.maps.MapMouseEvent) => {
          if (ev.latLng && pickCbRef.current) {
            pickCbRef.current(Number(ev.latLng.lat().toFixed(6)), Number(ev.latLng.lng().toFixed(6)));
          }
        });
      }
      created.push(pin);
    }

    overlaysRef.current = created;
  }, [mapReady, wards, showWards, complaints, hotspots, showHotspots, showHeat, tankers, deliveries, staff, qrAssets, pickLocation, selectedWardId]);

  // Smooth pan when pickLocation changes
  useEffect(() => {
    if (pickLocation && mapRef.current && mapReady) {
      mapRef.current.panTo(toLatLng(pickLocation.lat, pickLocation.lng));
    }
  }, [pickLocation?.lat, pickLocation?.lng, mapReady]);

  if (mapError) {
    return (
      <div
        className={`relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex flex-col items-center justify-center p-6 text-center ${className}`}
        style={{ height }}
      >
        <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-2.5">
          {mapError === 'MISSING_KEY' ? <MapPin className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
        </div>
        <h3 className="text-sm font-bold text-civic-900">
          {mapError === 'MISSING_KEY'
            ? 'Google Maps API Key Required'
            : mapError === 'AUTH_FAILURE'
            ? 'Google Maps Authentication Failed'
            : 'Unable to Load Google Maps'}
        </h3>
        <p className="text-xs text-slate-600 mt-1 max-w-md">
          {mapError === 'MISSING_KEY' ? (
            <>
              Add <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px]">VITE_GOOGLE_MAPS_API_KEY</code> to your root <code className="font-mono text-[11px]">.env</code> file (with <strong>Maps JavaScript API</strong> enabled) and restart the web server.
            </>
          ) : mapError === 'AUTH_FAILURE' ? (
            <>
              Check that <code className="font-mono text-[11px]">VITE_GOOGLE_MAPS_API_KEY</code> is valid, billing is enabled, <strong>Maps JavaScript API</strong> is enabled, and this origin is allowed.
            </>
          ) : (
            <>Check your internet connection or ad-blocker and ensure Google Maps scripts are reachable.</>
          )}
        </p>
        {onPickLocation && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <label className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
              <span className="text-slate-500 font-semibold">Lat</span>
              <input
                type="number"
                step="0.0001"
                value={pickLocation?.lat ?? centerLat}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) onPickLocation(v, pickLocation?.lng ?? centerLng);
                }}
                className="w-24 font-mono text-slate-900 focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
              <span className="text-slate-500 font-semibold">Lng</span>
              <input
                type="number"
                step="0.0001"
                value={pickLocation?.lng ?? centerLng}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) onPickLocation(pickLocation?.lat ?? centerLat, v);
                }}
                className="w-24 font-mono text-slate-900 focus:outline-none"
              />
            </label>
            {wards.length > 0 && (
              <select
                value={selectedWardId ?? ''}
                onChange={(e) => {
                  const w = wards.find((x) => x.id === Number(e.target.value));
                  if (w) onPickLocation(Number(w.center_lat), Number(w.center_lng));
                }}
                className="bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700"
              >
                <option value="">Jump to Ward...</option>
                {wards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} · {w.name_en}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${className}`} style={{ height }}>
      <div ref={containerRef} className="w-full h-full" />
      {onPickLocation && (
        <div className="absolute top-3 left-3 z-10 rounded-lg bg-white/95 backdrop-blur border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-civic-900 shadow-sm pointer-events-none">
          Click or drag pin to set GPS location
        </div>
      )}
      {hoveredWard && (
        <div className="absolute bottom-3 left-3 z-10 rounded-md bg-civic-900/90 text-white px-2.5 py-1 text-[11px] font-semibold shadow-sm pointer-events-none">
          {hoveredWard}
        </div>
      )}
    </div>
  );
}
