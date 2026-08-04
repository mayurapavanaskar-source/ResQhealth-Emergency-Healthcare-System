// server.js
// Entry point for the Emergency Healthcare Response System backend.

require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const emergencyRoutes = require("./routes/emergencyRoutes");

// Connect to MongoDB Atlas
connectDB();

const app = express();
const server = http.createServer(app);

// Allow multiple origins (local dev + deployed Vercel frontend), comma separated in .env
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",");

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

// --- Socket.IO setup ---
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Patients join a personal room so we can push status updates directly to them
  socket.on("join:patient", (patientId) => {
    socket.join(`patient:${patientId}`);
  });

  // Hospitals & volunteers join a shared "responders" room to receive new SOS alerts
  socket.on("join:responders", (userId) => {
  // Shared room can still be useful for general responder updates
  socket.join("responders");

  // Personal responder room for targeted notifications
  if (userId) {
    socket.join(`responder:${userId}`);
  }
});

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Make io accessible inside route controllers via req.app.get("io")
app.set("io", io);

// --- Routes ---
app.get("/", (req, res) => {
  res.json({ message: "Emergency Healthcare Response System API is running" });
});
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date() }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/emergency", emergencyRoutes);

// 404 + error handlers (must be last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
