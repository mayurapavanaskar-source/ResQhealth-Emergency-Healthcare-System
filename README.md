# 🚑 ResQhealth

**ResQhealth** is a full-stack Emergency Healthcare Response System that connects patients with nearby volunteers and hospitals during medical emergencies.

The system uses **real-time communication and location-based matching** to coordinate emergency assistance efficiently.

## Live Deployment

- **Frontend:** [https://emergency-healthcare-frontend.onrender.com](https://emergency-healthcare-frontend.onrender.com)
- **Backend health:** [https://emergency-healthcare-backend.onrender.com/api/health](https://emergency-healthcare-backend.onrender.com/api/health)

---

## ✨ Key Features

### 🆘 Patient
- Raise an emergency SOS request
- Share current location
- Track emergency status in real time
- View assigned volunteer and hospital
- Cancel an active request
- View emergency history

### 🚑 Volunteer
- Receive emergency requests from patients within a **10 km radius**
- Accept emergency requests
- Navigate to the patient's location
- Update status to **Help on the Way**
- Mark **Patient Picked Up**
- Navigate to the assigned hospital
- Complete the emergency
- Automatically becomes unavailable while handling an emergency

### 🏥 Hospital
- Hospitals are assigned automatically
- The **nearest hospital** is selected based on the patient's location
- Only the selected hospital receives the assigned emergency
- View emergency and patient details

---

## 🔄 Emergency Workflow

```text
Patient Raises SOS
        ↓
Location Captured
        ↓
Available Volunteers Within 10 km Notified
        ↓
Volunteer Accepts Request
        ↓
Nearest Hospital Automatically Assigned
        ↓
Volunteer Navigates to Patient
        ↓
Help on the Way
        ↓
Patient Picked Up
        ↓
Volunteer Navigates to Hospital
        ↓
Emergency Completed
```

The system also prevents multiple volunteers from accepting the same emergency simultaneously using an **atomic MongoDB update**.

---

## 🛠️ Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS
- Axios
- Socket.IO Client

### Backend
- Node.js
- Express.js
- Socket.IO
- JWT Authentication
- bcryptjs

### Database
- MongoDB
- Mongoose
- GeoJSON
- MongoDB `2dsphere` geospatial queries

### Location & Navigation
- Browser Geolocation API
- Google Maps Directions

---

## 📁 Project Structure

```text
ResQhealth/
│
├── backend/
│   ├── config/              # Database configuration
│   ├── controllers/         # API and application logic
│   ├── middleware/          # Authentication and error handling
│   ├── models/              # MongoDB models
│   ├── routes/              # API routes
│   ├── utils/               # Utility functions
│   ├── .env.example         # Backend environment variables template
│   ├── package.json
│   └── server.js            # Backend entry point
│
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios/API configuration
│   │   ├── components/      # Reusable React components
│   │   ├── context/         # Authentication/context management
│   │   ├── pages/           # Application pages
│   │   ├── styles/          # CSS styles
│   │   ├── App.jsx          # Main React component
│   │   └── main.jsx         # Frontend entry point
│   │
│   ├── .env.example         # Frontend environment variables template
│   ├── index.html
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚡ Real-Time & Location-Based System

**Socket.IO** provides real-time communication between patients, volunteers, and hospitals.

MongoDB geospatial queries are used to:

- Find available volunteers within **10 km** of the patient
- Automatically identify the **nearest hospital**
- Store patient, volunteer, and hospital locations using GeoJSON

---

## ⚙️ Run Locally

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Create the required `.env` files using the provided `.env.example` files.

> Never commit actual environment variables, passwords, JWT secrets, or database credentials to GitHub.

---

## 🚀 Deployment

ResQhealth is designed to be deployed using:

- **Vercel** — Frontend
- **Render** — Backend
- **MongoDB Atlas** — Database

---

## 🔮 Future Enhancements

- Live ambulance tracking
- Estimated arrival time
- Hospital bed availability
- Push/SMS emergency notifications
- Specialty-based hospital selection
- Live route tracking

---

## 📌 Project Status

Core emergency response functionality is implemented, including:

**SOS → Nearby Volunteer → Nearest Hospital → Patient Pickup → Hospital Navigation → Emergency Completion**

---

## 📄 License

This project is developed for educational and academic purposes.
