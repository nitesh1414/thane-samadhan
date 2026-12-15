import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  STATUS_COLORS,
  THANE_CENTER,
  type Complaint,
  type QrAsset,
  type TankerDelivery,
  type Ward,
  type WaterTanker,
} from '@ts360/shared';

const WARD_PALETTE = ['#2563EB', '#0E7490', '#7C3AED', '#059669', '#D97706', '#0F2D52', '#DB2777', '#4F46E5', '#EA580C'];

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
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const pickCbRef = useRef(onPickLocation);
  pickCbRef.current = onPickLocation;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = group;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickCbRef.current) {
        pickCbRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layersRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    // 1. Ward GeoJSON polygons
    if (showWards && wards.length) {
      wards.forEach((w, idx) => {
        if (!w.geojson?.coordinates?.[0]) return;
        const latLngs = w.geojson.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
        const isSel = selectedWardId === w.id;
        const color = WARD_PALETTE[idx % WARD_PALETTE.length];
        const poly = L.polygon(latLngs, {
          color: isSel ? '#D95D16' : color,
          weight: isSel ? 3 : 1.5,
          opacity: isSel ? 0.95 : 0.65,
          fillColor: color,
          fillOpacity: isSel ? 0.22 : 0.08,
        });
        poly.bindTooltip(`${w.code} · ${w.name_en}`, {
          sticky: true,
          className: 'ward-tooltip',
          direction: 'top',
        });
        if (onSelectWard) {
          poly.on('click', (ev) => {
            if (!pickCbRef.current) {
              L.DomEvent.stopPropagation(ev);
              onSelectWard(w);
            }
          });
        }
        poly.addTo(group);
      });
    }

    // 2. Heat density overlay circles
    if (showHeat && complaints.length) {
      complaints.forEach((c) => {
        const isBreach = Boolean(c.sla_breached);
        L.circle([c.lat, c.lng], {
          radius: isBreach ? 420 : 280,
          stroke: false,
          fillColor: isBreach ? '#DC2626' : '#EA580C',
          fillOpacity: isBreach ? 0.24 : 0.14,
          interactive: false,
        }).addTo(group);
      });
    }

    // 3. Hotspot clusters
    if (showHotspots && hotspots.length) {
      hotspots.forEach((h) => {
        const col = h.severity === 'CRITICAL' ? '#B91C1C' : h.severity === 'HIGH' ? '#EA580C' : '#D97706';
        L.circle([h.center_lat, h.center_lng], {
          radius: h.radius_m,
          color: col,
          weight: 2,
          dashArray: '6 4',
          fillColor: col,
          fillOpacity: 0.16,
        })
          .bindPopup(
            `<div style="font-size:12px;min-width:170px">
              <strong style="color:${col}">Hotspot ${h.id} (${h.severity})</strong><br/>
              ${h.ward_name}<br/>
              <b>${h.count}</b> open complaints (${h.breached_count} SLA breached)<br/>
              Dominant: ${h.dominant_category}
            </div>`
          )
          .addTo(group);
      });
    }

    // 4. Complaints
    complaints.forEach((c) => {
      const st = STATUS_COLORS[c.status] || STATUS_COLORS.SUBMITTED;
      const isBreach = Boolean(c.sla_breached) && !['RESOLVED', 'CLOSED'].includes(c.status);
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: isBreach ? 8.5 : 6.5,
        color: '#FFFFFF',
        weight: 2,
        fillColor: isBreach ? '#DC2626' : st.hex,
        fillOpacity: 0.95,
      });
      marker.bindPopup(
        `<div style="font-size:12px;min-width:200px;line-height:1.4">
          <div style="font-weight:700;color:#0F2D52">${c.ticket_no} ${isBreach ? '<span style="color:#DC2626">● SLA</span>' : ''}</div>
          <div style="font-weight:600;margin-top:2px">${c.title}</div>
          <div style="color:#475569;font-size:11px;margin-top:2px">${c.ward_name_en || ''} · ${c.category_code}</div>
          <div style="font-size:11px;margin-top:4px">Status: <b>${c.status}</b> · Priority: <b>${c.priority}</b></div>
        </div>`
      );
      if (onSelectComplaint) {
        marker.on('click', () => onSelectComplaint(c));
      }
      marker.addTo(group);
    });

    // 5. QR Assets
    qrAssets.forEach((a) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:20px;height:20px;border-radius:5px;background:#0F2D52;border:2px solid #fff;color:#fff;font-size:9px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.3)">QR</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      L.marker([a.lat, a.lng], { icon })
        .bindPopup(`<div style="font-size:12px"><b>${a.label}</b><br/><code style="font-size:10px">${a.qr_code}</code><br/>${a.address}</div>`)
        .addTo(group);
    });

    // 6. Water Tankers & delivery routes
    deliveries.forEach((d) => {
      if (['IN_TRANSIT', 'DISPATCHED'].includes(d.status)) {
        const destIcon = L.divIcon({
          className: '',
          html: `<div style="width:14px;height:14px;border-radius:999px;background:#0E7490;border:2px solid #fff;box-shadow:0 0 0 3px rgba(14,116,144,.25)"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([d.dest_lat, d.dest_lng], { icon: destIcon })
          .bindPopup(`<div style="font-size:12px"><b>Drop: ${d.society_or_area}</b><br/>${d.request_code} · ${d.quantity_liters}L<br/>ETA: ~${d.eta_minutes ?? '--'} min</div>`)
          .addTo(group);

        const tanker = tankers.find((t) => t.id === d.tanker_id);
        if (tanker) {
          L.polyline(
            [
              [tanker.current_lat, tanker.current_lng],
              [d.dest_lat, d.dest_lng],
            ],
            { color: '#0E7490', weight: 2.5, dashArray: '6 6', opacity: 0.8 }
          ).addTo(group);
        }
      }
    });

    tankers.forEach((t) => {
      const active = ['IN_TRANSIT', 'DISPATCHED'].includes(t.status);
      const icon = L.divIcon({
        className: '',
        html: `<div style="padding:2px 6px;border-radius:999px;background:${active ? '#0E7490' : '#475569'};color:#fff;font-size:10px;font-weight:700;border:2px solid #fff;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.3)">💧 ${t.vehicle_no.slice(-4)}</div>`,
        iconSize: [52, 22],
        iconAnchor: [26, 11],
      });
      L.marker([t.current_lat, t.current_lng], { icon })
        .bindPopup(
          `<div style="font-size:12px"><b>${t.vehicle_no}</b> (${t.capacity_liters}L)<br/>Driver: ${t.driver_name}<br/>Status: <b>${t.status}</b> · ${t.speed_kmph} km/h<br/>Station: ${t.filling_station}</div>`
        )
        .addTo(group);
    });

    // 7. Field Staff live GPS pins
    staff.forEach((s) => {
      if (s.last_lat == null || s.last_lng == null) return;
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:22px;height:22px;border-radius:999px;background:#047857;border:2px solid #fff;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.3)">${s.full_name.charAt(0)}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker([s.last_lat, s.last_lng], { icon })
        .bindPopup(`<div style="font-size:12px"><b>${s.full_name}</b><br/>${s.designation || 'Field Staff'}<br/>${s.ward_name || ''}</div>`)
        .addTo(group);
    });

    // 8. Picker marker
    if (pickLocation) {
      const pinIcon = L.divIcon({
        className: '',
        html: `<div style="width:24px;height:24px;border-radius:999px 999px 999px 0;background:#D95D16;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.35)"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 24],
      });
      L.marker([pickLocation.lat, pickLocation.lng], { icon: pinIcon }).addTo(group);
    }
  }, [wards, showWards, complaints, hotspots, showHotspots, showHeat, tankers, deliveries, staff, qrAssets, pickLocation, selectedWardId]);

  // Smooth pan when pickLocation changes substantially
  useEffect(() => {
    if (pickLocation && mapRef.current) {
      mapRef.current.panTo([pickLocation.lat, pickLocation.lng], { animate: true });
    }
  }, [pickLocation?.lat, pickLocation?.lng]);

  return (
    <div className={`relative rounded-xl overflow-hidden border border-slate-200 ${className}`} style={{ height }}>
      <div ref={containerRef} className="w-full h-full" />
      {onPickLocation && (
        <div className="absolute top-3 left-12 z-[400] rounded-lg bg-white/95 backdrop-blur border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-civic-900 shadow-sm pointer-events-none">
          Click anywhere on the map to move GPS pin
        </div>
      )}
    </div>
  );
}
