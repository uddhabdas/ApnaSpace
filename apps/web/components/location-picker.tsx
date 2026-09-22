'use client';

import { useState } from 'react';
import { MapPin, Navigation, ExternalLink, Check } from 'lucide-react';

interface LocationPickerProps {
  latitude?: number | null;
  longitude?: number | null;
  locality?: string;
  city?: string;
  onLocationChange: (coords: { latitude: number; longitude: number; accuracy?: string }) => void;
  readOnly?: boolean;
}

const CITY_PRESETS = [
  { name: 'Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'HSR Layout, Bengaluru', lat: 12.9121, lng: 77.6446 },
  { name: 'Whitefield, Bengaluru', lat: 12.9698, lng: 77.7500 },
  { name: 'Hitec City, Hyderabad', lat: 17.4435, lng: 78.3772 },
  { name: 'Gachibowli, Hyderabad', lat: 17.4401, lng: 78.3489 },
  { name: 'Hinjewadi, Pune', lat: 18.5913, lng: 73.7389 },
  { name: 'Viman Nagar, Pune', lat: 18.5679, lng: 73.9143 },
  { name: 'Cyber Hub, Gurugram', lat: 28.4950, lng: 77.0895 },
  { name: 'Sector 62, Noida', lat: 28.6280, lng: 77.3649 },
  { name: 'Powai, Mumbai', lat: 19.1176, lng: 72.9060 },
  { name: 'OMR, Chennai', lat: 12.9165, lng: 80.2285 },
];

export function LocationPicker({
  latitude,
  longitude,
  locality,
  city,
  onLocationChange,
  readOnly = false,
}: LocationPickerProps) {
  const [latInput, setLatInput] = useState<string>(latitude !== undefined && latitude !== null ? String(latitude) : '');
  const [lngInput, setLngInput] = useState<string>(longitude !== undefined && longitude !== null ? String(longitude) : '');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleApplyInputs = () => {
    const parsedLat = parseFloat(latInput);
    const parsedLng = parseFloat(lngInput);

    if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError('Latitude must be a valid number between -90 and 90');
      return;
    }
    if (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError('Longitude must be a valid number between -180 and 180');
      return;
    }

    setError(null);
    onLocationChange({ latitude: parsedLat, longitude: parsedLng, accuracy: 'EXACT' });
    setSuccessMsg('Coordinates updated');
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  const handleDetect = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLocating(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setLatInput(String(lat));
        setLngInput(String(lng));
        onLocationChange({ latitude: lat, longitude: lng, accuracy: 'EXACT' });
        setSuccessMsg('Current GPS coordinates detected!');
        setTimeout(() => setSuccessMsg(null), 3000);
      },
      (err) => {
        setLocating(false);
        setError(`Unable to retrieve location: ${err.message}`);
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  };

  const handlePresetSelect = (preset: { lat: number; lng: number; name: string }) => {
    setLatInput(String(preset.lat));
    setLngInput(String(preset.lng));
    setError(null);
    onLocationChange({ latitude: preset.lat, longitude: preset.lng, accuracy: 'PRESET' });
    setSuccessMsg(`Applied preset for ${preset.name}`);
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  const currentLat = parseFloat(latInput);
  const currentLng = parseFloat(lngInput);
  const hasValidCoords = !isNaN(currentLat) && !isNaN(currentLng);

  // OpenStreetMap embed bounding box
  const bbox = hasValidCoords
    ? `${currentLng - 0.01},${currentLat - 0.01},${currentLng + 0.01},${currentLat + 0.01}`
    : '77.58,12.92,77.65,12.98';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-brand" />
          <h3 className="font-semibold text-ink text-base">Location & Coordinates (GIS)</h3>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={handleDetect}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition"
          >
            <Navigation className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Detecting...' : 'Detect GPS Location'}
          </button>
        )}
      </div>

      <p className="text-xs text-muted">
        Accurate coordinates allow prospective residents to discover this PG when searching &quot;Near Me&quot; on the public portal.
      </p>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          <Check className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Latitude (-90 to 90)
          </label>
          <input
            type="number"
            step="0.000001"
            value={latInput}
            onChange={(e) => setLatInput(e.target.value)}
            disabled={readOnly}
            placeholder="e.g. 12.935240"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none disabled:bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Longitude (-180 to 180)
          </label>
          <input
            type="number"
            step="0.000001"
            value={lngInput}
            onChange={(e) => setLngInput(e.target.value)}
            disabled={readOnly}
            placeholder="e.g. 77.624510"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none disabled:bg-slate-50"
          />
        </div>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span>Quick hubs:</span>
            {CITY_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => handlePresetSelect(p)}
                className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                {p.name.split(',')[0]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleApplyInputs}
            className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand/90 transition"
          >
            Apply Coordinates
          </button>
        </div>
      )}

      {/* Map Preview via OpenStreetMap */}
      <div className="relative rounded-lg border border-slate-200 overflow-hidden bg-slate-100">
        {hasValidCoords ? (
          <div className="space-y-1">
            <iframe
              title="Location Map"
              width="100%"
              height="200"
              frameBorder="0"
              scrolling="no"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${currentLat}%2C${currentLng}`}
              className="w-full h-48 border-0"
            />
            <div className="p-2 bg-white flex items-center justify-between text-xs text-slate-500 border-t border-slate-200">
              <span>
                Coordinates: {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
                {locality || city ? ` • ${[locality, city].filter(Boolean).join(', ')}` : ''}
              </span>
              <a
                href={`https://www.openstreetmap.org/?mlat=${currentLat}&mlon=${currentLng}#map=16/${currentLat}/${currentLng}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-brand hover:underline font-medium"
              >
                Open in OSM <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 text-center text-muted">
            <MapPin className="h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">No coordinates entered yet</p>
            <p className="text-xs max-w-xs mt-1">
              Enter latitude and longitude or use &quot;Detect GPS Location&quot; to show an interactive map preview.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
