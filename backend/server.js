import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import express from "express";
import session from "express-session";
import "./config/db.js"; // loads .env
import passport from "./middleware/authMiddleware.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { createSocketServer } from "./socket.js";

const app = express();
const port = process.env.PORT || 5000;

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax" },
});

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(sessionMiddleware);
app.use(passport.session());

app.use("/api/user", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/message", messageRoutes);
app.use("/api", notFound);

if (process.env.NODE_ENV === "production") {
  const buildDir = fileURLToPath(new URL("../frontend/build", import.meta.url));
  app.use(express.static(buildDir));
  app.get("/{*path}", (req, res) => res.sendFile(path.join(buildDir, "index.html")));
}

app.use(notFound);
app.use(errorHandler);

const server = app.listen(port, () => console.log(`Server listening on port ${port}`));

app.set("io", createSocketServer(server, { sessionMiddleware, passport }));
