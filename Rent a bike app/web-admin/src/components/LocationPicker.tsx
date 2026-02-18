import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LocationPicker.css';

const DEFAULT_CENTER: [number, number] = [43.85, 18.35];
const DEFAULT_ZOOM = 14;


const pinIcon = L.divIcon({
  className: 'location-picker-pin',
  html: '<div class="location-picker-pin-inner"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function MapClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    dblclick: (e) => {
      e.originalEvent.preventDefault();
      e.originalEvent.stopPropagation();
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function SetViewToUserLocation({ userCenter }: { userCenter: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (userCenter) {
      map.setView(userCenter, DEFAULT_ZOOM);
    }
  }, [map, userCenter]);
  return null;
}

interface LocationPickerProps {
  
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  
  onChange: (lat: number, lng: number) => void;
  
  defaultCenter?: [number, number];
  
  height?: number;
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange,
  defaultCenter = DEFAULT_CENTER,
  height = 280,
}: LocationPickerProps) {
  const [userCenter, setUserCenter] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCenter([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  }, []);

  const hasPosition = latitude != null && longitude != null;
  const initialCenter: [number, number] =
    latitude != null && longitude != null
      ? [latitude, longitude]
      : userCenter ?? defaultCenter;

  return (
    <div className="location-picker">
      <div className="location-picker-map" style={{ height }}>
        <MapContainer
          center={initialCenter}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%', borderRadius: 8 }}
          scrollWheelZoom
          doubleClickZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {!hasPosition && userCenter && (
            <SetViewToUserLocation userCenter={userCenter} />
          )}
          {hasPosition && (
            <Marker
              position={[latitude!, longitude!]}
              icon={pinIcon}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const pos = e.target.getLatLng();
                  onChange(pos.lat, pos.lng);
                },
              }}
            />
          )}
          <MapClickHandler onPick={onChange} />
        </MapContainer>
      </div>
      {hasPosition && (
        <p className="location-picker-coords">
          {Number(latitude).toFixed(6)}, {Number(longitude).toFixed(6)}
        </p>
      )}
    </div>
  );
}
