import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import apiRoutes from "./routes/api.js";
import { startHarvestScheduler } from "./services/harvest/harvestService.js";
import { warmupJournalMatcher } from "./services/journalMatcherService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env regardless of the directory the process was started from.
dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 5000;

// Vite build output (repo-root/dist). Resolved from this file so the server can
// be started from any working directory.
const FRONTEND_DIST = path.resolve(__dirname, "../dist");
const FRONTEND_INDEX = path.join(FRONTEND_DIST, "index.html");
const hasFrontendBuild = fs.existsSync(FRONTEND_INDEX);

// Middleware
// CSP is disabled: the app loads Google Fonts, remote journal cover images and
// Radix inline styles, which the default helmet policy blocks.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression()); // Compress responses
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || "http://localhost:5173",
      "http://localhost:8080",
      "http://localhost:5173",
    ],
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    service: "ResearchSphere API Server",
  });
});

// API Routes
app.use("/api", apiRoutes);

// Built frontend (React SPA). Hashed assets are safe to cache for a year.
if (hasFrontendBuild) {
  app.use(
    express.static(FRONTEND_DIST, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    }),
  );
}

// SPA fallback: every non-API GET returns index.html so client-side routes work
// on a hard refresh. Registered after /api and the static handler on purpose.
app.get("*", (req, res, next) => {
  const isApiPath = req.path === "/api" || req.path.startsWith("/api/");
  if (isApiPath || !hasFrontendBuild) {
    next();
    return;
  }
  res.sendFile(FRONTEND_INDEX, { headers: { "Cache-Control": "no-cache" } });
});

// 404 handler (API routes, and non-GET requests when a build is served)
app.use((req, res) => {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 ResearchSphere server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(
    hasFrontendBuild
      ? `🖥️  Serving frontend from ${FRONTEND_DIST}`
      : "🖥️  No frontend build found (run `npm run build` at the repo root)",
  );
  console.log(
    `🌐 CORS enabled for: ${process.env.FRONTEND_URL || "http://localhost:5173"}`,
  );
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
  startHarvestScheduler();

  // Load the journal matching corpus + pre-built embedding index in the
  // background. The embedding model itself stays lazy until the first search.
  warmupJournalMatcher()
    .then((status) => {
      console.log(
        `🧭 Journal matcher ready: ${status.journals} journals, ${status.chunks} chunks${
          status.indexLoaded ? "" : " (embedding index not built — BM25 fallback)"
        }${
          status.indexLoaded && !status.modelAvailable
            ? " (embedding model missing — keyword-only matching)"
            : ""
        }`,
      );
    })
    .catch((error) => {
      console.warn(`⚠️ Journal matcher warmup failed: ${error.message}`);
    });
});

export default app;
