// src/pages/Register.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

const DASHBOARD_PATH = {
  patient: "/patient",
  hospital: "/hospital",
  volunteer: "/volunteer",
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("patient");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    bloodGroup: "",
    hospitalName: "",
    registrationNumber: "",
    skills: "",
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { ...form, role };
      if (role === "volunteer") {
        payload.skills = form.skills
          ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
          : [];
      }
      const user = await register(payload);
      navigate(DASHBOARD_PATH[user.role] || "/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card wide">
        <div className="auth-header">
          <h1>Create your account</h1>
          <p>Join as a patient, hospital, or volunteer</p>
        </div>

        <div className="role-select">
          {["patient", "hospital", "volunteer"].map((r) => (
            <div
              key={r}
              className={`role-option ${role === r ? "active" : ""}`}
              onClick={() => setRole(r)}
            >
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </div>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">{role === "hospital" ? "Contact Person Name" : "Full Name"}</label>
              <input id="name" name="name" required value={form.name} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" name="email" required value={form.email} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                name="password"
                minLength={6}
                required
                value={form.password}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input id="phone" name="phone" required value={form.phone} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input id="address" name="address" value={form.address} onChange={handleChange} />
          </div>

          {role === "patient" && (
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
          )}

          {role === "hospital" && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="hospitalName">Hospital Name</label>
                <input
                  id="hospitalName"
                  name="hospitalName"
                  required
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

          {role === "volunteer" && (
            <div className="form-group">
              <label htmlFor="skills">Skills (comma separated, e.g. First Aid, CPR, Driving)</label>
              <input id="skills" name="skills" value={form.skills} onChange={handleChange} />
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? <span className="spinner" /> : "Create Account"}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
