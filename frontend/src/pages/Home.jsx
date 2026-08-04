// src/pages/Home.jsx
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/home.css";

const DASHBOARD_PATH = {
  patient: "/patient",
  hospital: "/hospital",
  volunteer: "/volunteer",
  admin: "/admin",
};

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="hero-eyebrow">Real-time emergency coordination</span>
            <h1>Help finds you faster.</h1>
            <p className="hero-sub">
              One tap connects patients to nearby volunteers and hospitals — with live location,
              instant alerts, and real-time status updates from request to rescue.
            </p>
            <div className="hero-actions">
              {user ? (
                <Link to={DASHBOARD_PATH[user.role] || "/"} className="btn btn-accent">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-accent">
                    Get Started
                  </Link>
                  <Link to="/login" className="btn btn-outline">
                    Log In
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="hero-visual">
            <div className="pulse-ring">
              <div className="pulse-ring-core">SOS</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container how-it-works">
        <h2>How it works</h2>
        <div className="steps-grid">
          <div className="step-card card">
            <div className="step-num">1</div>
            <h3>Request Help</h3>
            <p>Patients tap one button to share live location and emergency type.</p>
          </div>
          <div className="step-card card">
            <div className="step-num">2</div>
            <h3>Responders Notified</h3>
            <p>Nearby volunteers and hospitals see the alert instantly on their dashboard map.</p>
          </div>
          <div className="step-card card">
            <div className="step-num">3</div>
            <h3>Help Accepts</h3>
            <p>A volunteer or hospital accepts the request and starts heading over.</p>
          </div>
          <div className="step-card card">
            <div className="step-num">4</div>
            <h3>Live Status</h3>
            <p>The patient watches real-time progress: Searching → Accepted → On the Way.</p>
          </div>
        </div>
      </section>

      <section className="container roles-section">
        <h2>Built for every role</h2>
        <div className="roles-grid">
          <div className="role-card card">
            <h3>🧑‍🦽 Patients</h3>
            <p>Manage your medical profile and request emergency help in one tap.</p>
          </div>
          <div className="role-card card">
            <h3>🏥 Hospitals</h3>
            <p>View incoming emergencies, patient details, and coordinate response.</p>
          </div>
          <div className="role-card card">
            <h3>🙋 Volunteers</h3>
            <p>Accept nearby requests and guide help to where it's needed most.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
