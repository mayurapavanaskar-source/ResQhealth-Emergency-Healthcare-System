// src/pages/AdminDashboard.jsx
// Admin panel: view all users (with activate/deactivate), and full emergency history.

import { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import "../styles/dashboard.css";
import "../styles/admin.css";

const AdminDashboard = () => {
  const [tab, setTab] = useState("overview");
  const [users, setUsers] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, historyRes] = await Promise.all([
        api.get("/users", { params: roleFilter ? { role: roleFilter } : {} }),
        api.get("/emergency/history/all"),
      ]);
      setUsers(usersRes.data.users);
      setEmergencies(historyRes.data.emergencies);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const toggleStatus = async (id) => {
    try {
      const res = await api.put(`/users/${id}/status`);
      setUsers((prev) => prev.map((u) => (u._id === id ? res.data.user : u)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  };

  const counts = {
    patients: users.filter((u) => u.role === "patient").length,
    hospitals: users.filter((u) => u.role === "hospital").length,
    volunteers: users.filter((u) => u.role === "volunteer").length,
    activeEmergencies: emergencies.filter((e) => !["completed", "cancelled"].includes(e.status)).length,
  };

  return (
    <div className="container dashboard">
      <h1>Admin Panel</h1>
      <p className="text-muted">System-wide overview and management.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stat-cards">
        <div className="card stat-card">
          <div className="stat-number">{counts.patients}</div>
          <div className="stat-label">Patients</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{counts.hospitals}</div>
          <div className="stat-label">Hospitals</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{counts.volunteers}</div>
          <div className="stat-label">Volunteers</div>
        </div>
        <div className="card stat-card">
          <div className="stat-number">{counts.activeEmergencies}</div>
          <div className="stat-label">Active Emergencies</div>
        </div>
      </div>

      <div className="dash-tabs">
        <div className={`dash-tab ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
          Users
        </div>
        <div className={`dash-tab ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
          Emergency History
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : tab === "overview" ? (
        <div className="card">
          <div className="admin-filter-row">
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All Roles</option>
              <option value="patient">Patients</option>
              <option value="hospital">Hospitals</option>
              <option value="volunteer">Volunteers</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className="badge badge-progress">{u.role}</span>
                    </td>
                    <td>{u.phone || "—"}</td>
                    <td>
                      <span className={`badge ${u.isActive ? "badge-done" : "badge-cancelled"}`}>
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td>
                      {u.role !== "admin" && (
                        <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(u._id)}>
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Volunteer</th>
                  <th>Hospital</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {emergencies.map((e) => (
                  <tr key={e._id}>
                    <td>{e.patient?.name || "—"}</td>
                    <td>{e.type.replace(/_/g, " ")}</td>
                    <td>
                      <span
                        className={`badge ${
                          e.status === "completed"
                            ? "badge-done"
                            : e.status === "cancelled"
                            ? "badge-cancelled"
                            : "badge-progress"
                        }`}
                      >
                        {e.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>{e.acceptedByVolunteer?.name || "—"}</td>
                    <td>{e.acceptedByHospital?.name || "—"}</td>
                    <td>{new Date(e.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
