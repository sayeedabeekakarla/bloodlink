import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
import {
  BLOOD_GROUPS,
  CITY_PRESETS,
  type BloodBank,
  type BloodGroup,
  type BloodRequest,
  type DonorProfile,
} from '../types/bloodlink';

interface BloodLinkMapProps {
  center: { lat: number; lng: number };
  bloodGroupFilter: BloodGroup | 'ALL';
  donors: DonorProfile[];
  bloodBanks: BloodBank[];
  requests: BloodRequest[];
  onCenterChange: (coords: { lat: number; lng: number }, cityName?: string) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function BloodLinkMap({
  center,
  bloodGroupFilter,
  donors,
  bloodBanks,
  requests,
  onCenterChange,
}: BloodLinkMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 12,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setView([center.lat, center.lng], 12, { animate: true });
  }, [center.lat, center.lng]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Blood bank markers (deep crimson square/cross style)
    bloodBanks.forEach((bank) => {
      const units =
        bloodGroupFilter === 'ALL'
          ? BLOOD_GROUPS.reduce((sum, bg) => sum + (bank.inventory[bg] || 0), 0)
          : bank.inventory[bloodGroupFilter] || 0;
      const marker = L.circleMarker([bank.lat, bank.lng], {
        radius: 10,
        color: '#ffffff',
        weight: 2,
        fillColor: bank.verified ? '#C62828' : '#64748b',
        fillOpacity: 0.95,
      });
      marker.bindPopup(
        `<div style="min-width:180px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${escapeHtml(bank.name)}</div>
          <div style="color:#64748b;margin-bottom:4px;">${escapeHtml(bank.city)} · ${bank.verified ? 'Verified' : 'Pending verification'}</div>
          <div>${escapeHtml(bank.operatingHours)} · ${escapeHtml(bank.phone)}</div>
          <div style="margin-top:6px;font-weight:600;color:#C62828;">${bloodGroupFilter === 'ALL' ? 'Total stock' : escapeHtml(bloodGroupFilter) + ' stock'}: ${units} units</div>
        </div>`,
      );
      marker.addTo(group);
    });

    // Donor markers (approximate area for privacy, teal/emerald ring)
    donors
      .filter((d) => d.available)
      .forEach((donor) => {
        const marker = L.circleMarker([donor.lat, donor.lng], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#0f766e',
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="min-width:155px;font-size:12px;line-height:1.45;">
            <div style="font-weight:700;">${escapeHtml(donor.displayName)} (${escapeHtml(donor.bloodGroup)})</div>
            <div style="color:#64748b;">${escapeHtml(donor.area)}, ${escapeHtml(donor.city)}</div>
            <div style="margin-top:4px;">Approximate area · ${donor.verified ? 'Verified donor' : 'Donor'}</div>
          </div>`,
        );
        marker.addTo(group);
      });

    // Open blood request markers (amber alert)
    requests
      .filter((r) => r.status === 'open' || r.status === 'responding')
      .forEach((req) => {
        const marker = L.circleMarker([req.lat, req.lng], {
          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: req.urgency === 'critical' ? '#dc2626' : '#d97706',
          fillOpacity: 0.95,
        });
        marker.bindPopup(
          `<div style="min-width:170px;font-size:12px;line-height:1.45;">
            <div style="font-weight:700;">Request: ${escapeHtml(req.bloodGroup)} · ${req.unitsNeeded} units</div>
            <div>${escapeHtml(req.hospitalName)}, ${escapeHtml(req.city)}</div>
            <div style="color:#64748b;margin-top:3px;">Urgency: ${escapeHtml(req.urgency)} · Status: ${escapeHtml(req.status)}</div>
          </div>`,
        );
        marker.addTo(group);
      });
  }, [bloodBanks, donors, requests, bloodGroupFilter]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onCenterChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Silently keep current preset center if geolocation is denied
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CITY_PRESETS.slice(0, 6).map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => onCenterChange({ lat: c.lat, lng: c.lng }, c.name)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-[#C62828] hover:text-[#C62828] dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              {c.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C62828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A71E1E] transition-colors cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5" />
          Use my location
        </button>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div ref={containerRef} className="h-[440px] lg:h-[520px] w-full" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C62828]" />
            Verified Blood Banks
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />
            Available Donors (approximate area)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
            Active Blood Requests
          </span>
        </div>
      </div>
    </div>
  );
}
