"use client";

import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";

const facilityIcon = L.divIcon({
  className: "",
  html: '<div style="width:28px;height:28px;border:3px solid white;border-radius:50%;background:#1c7057;box-shadow:0 2px 8px #18352a66"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});
const userIcon = L.divIcon({
  className: "",
  html: '<div style="width:18px;height:18px;border:4px solid white;border-radius:50%;background:#4b83dd;box-shadow:0 1px 6px #18352a66"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapViewportSync({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [map, center]);
  return null;
}

export default function FacilityMap({
  facilities,
  center,
  userLocation,
}: {
  facilities: Array<{
    id: string;
    name: string;
    category: string;
    availability: string;
    latitude: number;
    longitude: number;
  }>;
  center: [number, number];
  userLocation: [number, number] | null;
}) {
  const [mapInstanceKey, setMapInstanceKey] = useState<number | null>(null);
  useEffect(() => {
    setMapInstanceKey((current) => (current ?? 0) + 1);
  }, []);

  if (mapInstanceKey === null) {
    return <div className="h-[420px] w-full rounded-2xl bg-surface-grey" />;
  }

  return (
    <MapContainer
      key={mapInstanceKey}
      center={center}
      zoom={12}
      scrollWheelZoom
      className="isolate z-0 h-full min-h-[420px] w-full rounded-2xl"
    >
      <MapViewportSync center={center} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {userLocation && (
        <Marker position={userLocation} icon={userIcon}>
          <Popup>Your approximate location</Popup>
        </Marker>
      )}
      {facilities.map((facility) => (
        <Marker
          key={facility.id}
          position={[facility.latitude, facility.longitude]}
          icon={facilityIcon}
        >
          <Popup>
            <strong>{facility.name}</strong>
            <br />
            {facility.category} · {facility.availability}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
