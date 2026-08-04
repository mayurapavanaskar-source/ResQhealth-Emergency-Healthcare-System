// src/components/StatusTracker.jsx
// Visual step tracker shown to the patient: Searching -> Volunteer Accepted
// -> Hospital Notified -> Help on the Way -> Completed

import "../styles/statusTracker.css";

const STEPS = [
  { key: "pending", label: "Searching for Help" },
  { key: "volunteer_accepted", label: "Volunteer Accepted" },
  { key: "hospital_notified", label: "Hospital Notified" },
  { key: "help_on_way", label: "Help is on the Way" },
  { key: "completed", label: "Completed" },
];

const StatusTracker = ({ status }) => {
  if (status === "cancelled") {
    return <div className="alert alert-error">This emergency request was cancelled.</div>;
  }

  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="status-tracker">
      {STEPS.map((step, idx) => {
        const state =
          idx < currentIndex ? "done" : idx === currentIndex ? "active" : "upcoming";
        return (
          <div className={`status-step status-step-${state}`} key={step.key}>
            <div className="status-dot">{state === "done" ? "✓" : idx + 1}</div>
            <div className="status-label">{step.label}</div>
            {idx < STEPS.length - 1 && <div className="status-line" />}
          </div>
        );
      })}
    </div>
  );
};

export default StatusTracker;
