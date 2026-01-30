import { useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import './Map.css';

// Bike type colors (same as mobile app)
const BIKE_TYPE_COLORS: Record<string, string> = {
  CITY: '#94AEE3',
  ELECTRIC: '#4CAF50',
  MOUNTAIN: '#FF9800',
};

function getBikeTypeColor(type: string): string {
  return BIKE_TYPE_COLORS[type] ?? '#94AEE3';
}

// Bike icon SVG (simple bike shape like mobile)
const BIKE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0-2 0v1a1 1 0 0 0 2 0V6z"/><path d="M12 17.5V14l-3-3 4-3 2 3h3"/></svg>';

function createBikeIcon(type: string) {
  const color = getBikeTypeColor(type);
  return L.divIcon({
    className: 'bike-marker-icon',
    html: `<div class="bike-marker-pin" style="background-color:${color}">${BIKE_ICON_SVG}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

interface Bike {
  id: string;
  bikeCode: string;
  type: string;
  status: string;
  currentLatitude: number | null;
  currentLongitude: number | null;
}

interface ParkingZone {
  id: string;
  name: string;
  latitude: number | string;
  longitude: number | string;
  radius: number;
  description?: string;
}

const DEFAULT_CENTER: [number, number] = [43.85, 18.35]; // Default: Sarajevo area
const DEFAULT_ZOOM = 12;

function FitBounds({
  bikes,
  zones,
  highlightBikeId,
}: {
  bikes: Bike[];
  zones: ParkingZone[];
  highlightBikeId: string | null;
}) {
  const map = useMap();
  const fitted = useRef(false);

  const bounds = useMemo(() => {
    const points: [number, number][] = [];
    bikes.forEach((b) => {
      if (b.currentLatitude != null && b.currentLongitude != null) {
        points.push([Number(b.currentLatitude), Number(b.currentLongitude)]);
      }
    });
    zones.forEach((z) => {
      points.push([Number(z.latitude), Number(z.longitude)]);
    });
    if (points.length === 0) return null;
    return L.latLngBounds(points);
  }, [bikes, zones]);

  useEffect(() => {
    if (highlightBikeId && bikes.length > 0) {
      const bike = bikes.find((b) => b.id === highlightBikeId);
      if (bike?.currentLatitude != null && bike?.currentLongitude != null) {
        map.flyTo([Number(bike.currentLatitude), Number(bike.currentLongitude)], 16);
        fitted.current = true;
        return;
      }
    }
    if (bounds && !fitted.current) {
      fitted.current = true;
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [map, bounds, highlightBikeId, bikes]);

  return null;
}

function Map() {
  const [searchParams] = useSearchParams();
  const highlightBikeId = searchParams.get('bikeId');

  const { data: bikes = [], isLoading: bikesLoading } = useQuery({
    queryKey: ['bikesMap'],
    queryFn: async () => {
      const response = await api.get('/bikes');
      return response.data.data || [];
    },
  });

  const { data: zones = [], isLoading: zonesLoading } = useQuery({
    queryKey: ['parkingZonesMap'],
    queryFn: async () => {
      const response = await api.get('/parking-zones');
      return response.data.data || [];
    },
  });

  const bikesWithLocation = useMemo(
    () =>
      (bikes as Bike[]).filter(
        (b) =>
          b.currentLatitude != null &&
          b.currentLongitude != null
      ),
    [bikes]
  );

  const isLoading = bikesLoading || zonesLoading;

  if (isLoading) {
    return (
      <div className="page-container">
        <h1 className="page-title">Map View</h1>
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-header">Map View</h1>
      <div className="map-container">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {(zones as ParkingZone[]).map((zone) => (
            <Circle
              key={zone.id}
              center={[Number(zone.latitude), Number(zone.longitude)]}
              radius={zone.radius}
              pathOptions={{
                color: '#FF9800',
                fillColor: '#FF9800',
                fillOpacity: 0.2,
                weight: 2,
              }}
            >
              <Popup>
                <div className="map-popup">
                  <h3>{zone.name}</h3>
                  {zone.description && <p>{zone.description}</p>}
                  <p className="map-popup-coords">
                    {Number(zone.latitude).toFixed(6)}, {Number(zone.longitude).toFixed(6)} · radius {zone.radius}m
                  </p>
                </div>
              </Popup>
            </Circle>
          ))}
          {bikesWithLocation.map((bike) => (
            <Marker
              key={bike.id}
              position={[Number(bike.currentLatitude), Number(bike.currentLongitude)]}
              icon={createBikeIcon(bike.type)}
            >
              <Popup>
                <div className="map-popup">
                  <h3>{bike.bikeCode}</h3>
                  <p>Type: {bike.type}</p>
                  <p>Status: {bike.status}</p>
                  <p className="map-popup-coords">
                    {Number(bike.currentLatitude).toFixed(6)}, {Number(bike.currentLongitude).toFixed(6)}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
          {bikesWithLocation.length > 0 || zones.length > 0 ? (
            <FitBounds
              bikes={bikesWithLocation}
              zones={zones}
              highlightBikeId={highlightBikeId}
            />
          ) : null}
        </MapContainer>
      </div>
      <div className="map-legend">
        <div className="legend-section">
          <h4>Legend</h4>
          <div className="legend-items">
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: BIKE_TYPE_COLORS.CITY }} />
              <span>City bike</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: BIKE_TYPE_COLORS.ELECTRIC }} />
              <span>Electric bike</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: BIKE_TYPE_COLORS.MOUNTAIN }} />
              <span>Mountain bike</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#FF9800' }} />
              <span>Parking zone</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Map;
