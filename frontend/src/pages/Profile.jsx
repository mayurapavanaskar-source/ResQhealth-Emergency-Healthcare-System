// src/pages/Profile.jsx
// Lets any logged-in user view/edit their profile. Fields shown adapt to role.

import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "../styles/auth.css";
import "../styles/profile.css";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const Profile = () => {
  const { user, updateUserInContext } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    bloodGroup: user?.bloodGroup || "",
    hospitalName: user?.hospitalName || "",
    registrationNumber: user?.registrationNumber || "",
    skills: (user?.skills || []).join(", "),
  });
  const [contacts, setContacts] = useState(
    user?.emergencyContacts?.length ? user.emergencyContacts : [{ name: "", phone: "", relation: "" }]
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleContactChange = (idx, field, value) => {
    const updated = [...contacts];
    updated[idx][field] = value;
    setContacts(updated);
  };

  const addContact = () => setContacts([...contacts, { name: "", phone: "", relation: "" }]);
  const removeContact = (idx) => setContacts(contacts.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const payload = { ...form };
      if (user.role === "patient") {
        payload.emergencyContacts = contacts.filter((c) => c.name || c.phone);
      }
      if (user.role === "volunteer") {
        payload.skills = form.skills.split(",").map((s) => s.trim()).filter(Boolean);
      }
      const res = await api.put("/users/profile", payload);
      updateUserInContext(res.data.user);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="container profile-page">
      <div className="card auth-card wide">
        <div className="auth-header">
          <h1>My Profile</h1>
          <p>{user.email} · <span className="badge badge-progress">{user.role}</span></p>
        </div>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input id="phone" name="phone" value={form.phone} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input id="address" name="address" value={form.address} onChange={handleChange} />
          </div>

          {user.role === "patient" && (
            <>
              <div className="form-group">
                <label htmlFor="bloodGroup">Blood Group</label>
                <select id="bloodGroup" name="bloodGroup" value={form.bloodGroup} onChange={handleChange}>
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Emergency Contacts</label>
                {contacts.map((c, idx) => (
                  <div className="contact-row" key={idx}>
                    <input
                      placeholder="Name"
                      value={c.name}
                      onChange={(e) => handleContactChange(idx, "name", e.target.value)}
                    />
                    <input
                      placeholder="Phone"
                      value={c.phone}
                      onChange={(e) => handleContactChange(idx, "phone", e.target.value)}
                    />
                    <input
                      placeholder="Relation"
                      value={c.relation}
                      onChange={(e) => handleContactChange(idx, "relation", e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => removeContact(idx)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button type="button" className="btn btn-outline btn-sm" onClick={addContact}>
                  + Add contact
                </button>
              </div>
            </>
          )}

          {user.role === "hospital" && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="hospitalName">Hospital Name</label>
                <input
                  id="hospitalName"
                  name="hospitalName"
                  value={form.hospitalName}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="registrationNumber">Registration Number</label>
                <input
                  id="registrationNumber"
                  name="registrationNumber"
                  value={form.registrationNumber}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          {user.role === "volunteer" && (
            <div className="form-group">
              <label htmlFor="skills">Skills (comma separated)</label>
              <input id="skills" name="skills" value={form.skills} onChange={handleChange} />
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
