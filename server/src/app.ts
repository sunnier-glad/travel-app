import path from "node:path";
import cors from "cors";
import express from "express";
import { isAllowedCorsOrigin } from "./config.js";
import { errorHandler, notFound } from "./middleware/error.js";
import aiRoutes from "./routes/ai.js";
import appRoutes from "./routes/app.js";
import authRoutes from "./routes/auth.js";
import draftRoutes from "./routes/drafts.js";
import friendRoutes from "./routes/friends.js";
import meRoutes from "./routes/me.js";
import messageRoutes from "./routes/messages.js";
import notificationRoutes from "./routes/notifications.js";
import postRoutes from "./routes/posts.js";
import tripMateRequestRoutes from "./routes/tripMateRequests.js";
import travelPlanRoutes from "./routes/travelPlans.js";
import checkinRoutes from "./routes/checkins.js";

const publicDir = path.resolve(process.cwd(), "public");

export const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, isAllowedCorsOrigin(origin));
    },
    credentials: false
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/app", appRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/trip-mate-requests", tripMateRequestRoutes);
app.use("/api/drafts", draftRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/travel-plans", travelPlanRoutes);
app.use("/api/checkins", checkinRoutes);

app.use(notFound);
app.use(errorHandler);
