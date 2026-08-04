// src/components/MapView.jsx
// Reusable map component built on react-leaflet + OpenStreetMap tiles (100% free,
// no API key required). Accepts a list of markers: [{ lat, lng, label, type }]

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

// Fix default marker icon paths (a common issue with bundlers + Leaflet)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Colored circular icons per marker type, built from inline SVG (no extra assets needed)
const makeIcon = (color) =>
  new L.DivIcon({
    className: "",
    html: `<div style="
      width:26px;height:26px;border-radius:50%;
      background:${color};border:3px solid #fff;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
    "></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

const ICONS = {
  patient: makeIcon("#E63946"),
  hospital: makeIcon("#0B5C6C"),
  volunteer: makeIcon("#2A9D8F"),
  default: makeIcon("#5A6B78"),
};

// Small helper that re-centers the map whenever the center prop changes
const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

const MapView = ({ center, markers = [], height = "360px", zoom = 13 }) => {
  const fallbackCenter = [20.5937, 78.9629]; // India, used if no location available yet

  return (
    <div style={{ height, width: "100%", borderRadius: "14px", overflow: "hidden" }}>
      <MapContainer
        center={center || fallbackCenter}
        zoom={center ? zoom : 5}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        {/* OpenStreetMap tiles - free, no API key needed */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center && <RecenterMap center={center} />}

        {markers.map((m, idx) => (
          <Marker
            key={idx}
            position={[m.lat, m.lng]}
            icon={ICONS[m.type] || ICONS.default}
          >
            {m.label && (
              <Popup>
                <strong>{m.label}</strong>
                {m.subLabel && (
                  <>
                    <br />
                    {m.subLabel}
                  </>
                )}
              </Popup>
            )}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default MapView;
