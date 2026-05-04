import express from "express";
import { initDb } from "./db/database.js";
import routes from "./api/routes.js";

const PORT = process.env.PORT ?? 3001;

function main() {
  // Initialize database
  initDb();
  console.log("✓ Database initialised");

  const app = express();
  // Parse JSON requests
  app.use(express.json());

  // CORS headers
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  // Serve static files
  const publicDir = new URL("../public", import.meta.url).pathname;
  app.use(express.static(publicDir));

  // API routes
  app.use("/api", routes);

  // Health check
  app.get("/health", (_, res) => res.json({ status: "ok" }));

  // Start server
  const server = app.listen(PORT, () =>
    console.log(`✓ Server listening on http://localhost:${PORT}`)
  );

  // Handle port conflicts
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Please stop the other process or set PORT to a free port.`);
      process.exit(1);
    }
    console.error("Server error:", err);
    process.exit(1);
  });
}

main();