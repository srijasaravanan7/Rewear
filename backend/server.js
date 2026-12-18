const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

dotenv.config();

const connectDB = require("./config/db");
const { ensureAdmin } = require("./scripts/createAdmin");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const messageRoutes = require("./routes/messageRoutes");
const orderRoutes = require("./routes/orderRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URLS || process.env.CLIENT_URL || "http://localhost:5173,http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true
  }
});

app.set("io", io);

function socketRoomForUser(userId) {
  return `user:${String(userId)}`;
}

// Only authenticated users may open a live connection, and each socket is
// bound to its own token owner. Clients cannot subscribe to other users.
io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = { userId: String(decoded.userId) };
    next();
  } catch (error) {
    next(new Error("Authentication required"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.user?.userId;

  if (userId) {
    socket.join(socketRoomForUser(userId));
  }
});

// Middleware
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Connect Database and ensure admin user exists
connectDB()
  .then(() => ensureAdmin())
  .catch((error) => {
    console.error("[admin-seed] Startup error:", error.message);
  });

// Test Route
app.get("/", (req, res) => {
  res.send("ReWear Backend is running");
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

// JSON/body parse error handler (must be after routes/body parsers usage context)
app.use((err, req, res, next) => {
  if (err && (err.type === "entity.parse.failed" || err.type === "entity.too.large")) {
    return res.status(err.type === "entity.too.large" ? 413 : 400).json({
      message:
        err.type === "entity.too.large"
          ? "Image is too large. Please upload a smaller image."
          : "Invalid request body."
    });
  }
  return next(err);
});

// Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
