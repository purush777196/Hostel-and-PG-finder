import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Crosshair, Loader2, MapPin, AlertCircle } from 'lucide-react';

// Ensure Leaflet's default marker assets resolve properly in Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru fallback

const MapClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(e) {
      onSelect({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
};

const MapViewUpdater = ({ lat, lng, hasCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (hasCoords) {
      map.setView([lat, lng], Math.max(map.getZoom(), 14), { animate: true });
    }
  }, [hasCoords, lat, lng, map]);

  return null;
};

export const MapPinPicker = ({ lat, lng, onChange }) => {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const numericLat = Number(lat);
  const numericLng = Number(lng);
  const hasCoords =
    lat !== '' &&
    lat !== null &&
    lat !== undefined &&
    lng !== '' &&
    lng !== null &&
    lng !== undefined &&
    Number.isFinite(numericLat) &&
    Number.isFinite(numericLng);

  const center = useMemo(
    () => (hasCoords ? [numericLat, numericLng] : DEFAULT_CENTER),
    [hasCoords, numericLat, numericLng]
  );

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    setGeoError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      (err) => {
        setGeoError(err.message || 'Unable to retrieve your current location.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-indigo-600" />
          <span>Click on the map or drag the pin to set your PG&apos;s exact coordinates.</span>
        </div>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" />
          )}
          <span>{locating ? 'Locating...' : 'Use My Current Location'}</span>
        </button>
      </div>

      {geoError && (
        <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{geoError}</span>
        </div>
      )}

      <div className="relative z-0 isolate h-64 w-full rounded-xl overflow-hidden border border-slate-300 shadow-sm">
        <MapContainer
          center={center}
          zoom={hasCoords ? 15 : 12}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={onChange} />
          <MapViewUpdater lat={numericLat} lng={numericLng} hasCoords={hasCoords} />
          {hasCoords && (
            <Marker
              position={[numericLat, numericLng]}
              draggable={true}
              eventHandlers={{
                dragend(e) {
                  const pos = e.target.getLatLng();
                  onChange({
                    lat: Number(pos.lat.toFixed(6)),
                    lng: Number(pos.lng.toFixed(6)),
                  });
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <p className="text-[11px] text-slate-500">
        {hasCoords
          ? `Pinned location: ${numericLat.toFixed(6)}, ${numericLng.toFixed(6)}`
          : 'No pin dropped yet. Click anywhere on the map or use your current location.'}
      </p>
    </div>
  );
};

export default MapPinPicker;
