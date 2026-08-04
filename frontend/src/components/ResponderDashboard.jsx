// src/components/ResponderDashboard.jsx
// Shared dashboard UI for both "hospital" and "volunteer" roles: they see
// incoming emergency requests, patient details, a live map, and can accept
// / progress requests. Used by HospitalDashboard.jsx and VolunteerDashboard.jsx.

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../api/axios";
import MapView from "./MapView";
import EmergencyCard from "./EmergencyCard";
import "../styles/dashboard.css";

const ResponderDashboard = ({ role, title, subtitle }) => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [emergencies, setEmergencies] = useState([]);
  const [tab, setTab] = useState("active"); // active | mine
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [sharingLocation, setSharingLocation] = useState(false);

  const fetchEmergencies = useCallback(async () => {
    try {
      const res = await api.get("/emergency");
      setEmergencies(res.data.emergencies);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchEmergencies();
  }, [fetchEmergencies]);

  // Real-time: new requests + updates to existing ones
  useEffect(() => {
    if (!socket) return;

    const handleNew = (emergency) => {
      setEmergencies((prev) => [emergency, ...prev]);
    };
    const handleUpdated = (updated) => {
      setEmergencies((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
    };

    socket.on("emergency:new", handleNew);
    socket.on("emergency:updated", handleUpdated);
    socket.on("hospital:newEmergency", handleNew);
    return () => {
      socket.off("emergency:new", handleNew);
      socket.off("emergency:updated", handleUpdated);
      socket.off("hospital:newEmergency", handleNew);
    };
  }, [socket]);

  // Optionally broadcast this responder's live location so patients can see them approaching
  const toggleShareLocation = () => {
    if (sharingLocation) {
      setSharingLocation(false);
      return;
    }
    if (!navigator.geolocation) {
      setError("Geolocation not supported by this browser.");
      return;
    }
    setSharingLocation(true);
    navigator.geolocation.getCurrentPosition(
  (pos) => {
    console.log("Latitude:", pos.coords.latitude);
    console.log("Longitude:", pos.coords.longitude);
    console.log("Accuracy:", pos.coords.accuracy, "meters");

    api
      .put("/users/location", {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      })
      .catch((err) => {
        console.error("Failed to update location:", err);
        setError("Failed to update location.");
      });
  },
  (err) => {
    console.error("Geolocation error:", err);
    setError("Unable to get your current location.");
    setSharingLocation(false);
  },
  {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0,
  }
);
  };

  const handleAccept = async (id) => {
    setActionLoading(true);
    setError("");
    try {
      const res = await api.put(`/emergency/${id}/accept`);
      setEmergencies((prev) => prev.map((e) => (e._id === id ? res.data.emergency : e)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to accept request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    setActionLoading(true);
    setError("");
    try {
      const res = await api.put(`/emergency/${id}/status`, { status });
      setEmergencies((prev) => prev.map((e) => (e._id === id ? res.data.emergency : e)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    } finally {
      setActionLoading(false);
    }
  };

  const idField = role === "volunteer" ? "acceptedByVolunteer" : "acceptedByHospital";
 const activeList = emergencies.filter((e) => {
  if (["completed", "cancelled"].includes(e.status)) {
    return false;
  }

  // For volunteers:
  // Show unassigned emergencies OR emergencies assigned to this volunteer
  if (role === "volunteer") {
    return (
      !e.acceptedByVolunteer ||
      e.acceptedByVolunteer?._id === user._id
    );
  }

  return true;
});
  const mineList = emergencies.filter((e) => e[idField] && e[idField]._id === user._id);
  const visibleList = tab === "active" ? activeList : mineList;

  // Map markers: all visible emergencies + this responder's own location if shared
  const markers = visibleList
    .filter((e) => e.location?.coordinates)
    .map((e) => ({
      lat: e.location.coordinates[1],
      lng: e.location.coordinates[0],
      label: e.patient?.name || "Patient",
      subLabel: e.type.replace(/_/g, " "),
      type: "patient",
    }));

  const center = markers.length ? [markers[0].lat, markers[0].lng] : null;

  return (
    <div className="container dashboard">
      <h1>{title}</h1>
      <p className="text-muted">{subtitle}</p>

      <div className="stat-cards">
        <div className="card stat-card">
          <div className="stat-number">{activeList.length}</div>
          <div className="stat-label">Active Requests</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{mineList.length}</div>
          <div className="stat-label">Assigned to Me</div>
        </div>
        <div className="card stat-card">
          <button className="btn btn-outline btn-sm" onClick={toggleShareLocation}>
            {sharingLocation ? "📍 Sharing Location" : "Share My Location"}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="dash-tabs">
        <div className={`dash-tab ${tab === "active" ? "active" : ""}`} onClick={() => setTab("active")}>
          All Active Requests
        </div>
        <div className={`dash-tab ${tab === "mine" ? "active" : ""}`} onClick={() => setTab("mine")}>
          Assigned to Me
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-list">
          {visibleList.length === 0 ? (
            <div className="card empty-state">No emergency requests right now.</div>
          ) : (
            visibleList.map((e) => (
              <EmergencyCard
                key={e._id}
                emergency={e}
                role={role}
                onAccept={handleAccept}
                onUpdateStatus={handleUpdateStatus}
                actionLoading={actionLoading}
              />
            ))
          )}
        </div>
        <div className="dash-map-wrap">
          <MapView center={center} markers={markers} height="500px" />
        </div>
      </div>
    </div>
  );
};

export default ResponderDashboard;
