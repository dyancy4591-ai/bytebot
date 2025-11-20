import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createProxyServer } from "http-proxy";
import next from "next";
import { createServer } from "http";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "9992", 10);

/**
 * Helper function to get environment variable with fallback options
 * Supports multiple environment variable names for backward compatibility
 */
function getEnvWithFallback(
  primaryKey: string,
  fallbackKeys: string[],
): string | undefined {
  const value = process.env[primaryKey];
  if (value) return value;

  for (const key of fallbackKeys) {
    const fallbackValue = process.env[key];
    if (fallbackValue) {
      console.log(
        `[INFO] Using ${key} as fallback for ${primaryKey}. Consider updating to use ${primaryKey}.`,
      );
      return fallbackValue;
    }
  }

  return undefined;
}

// Backend URLs with fallback support for legacy environment variable names
const BYTEBOT_AGENT_BASE_URL = getEnvWithFallback("BYTEBOT_AGENT_BASE_URL", [
  "API_BASE_URL",
  "AGENT_URL",
  "BACKEND_URL",
  "PROXY_URL",
]);

const BYTEBOT_DESKTOP_VNC_URL = getEnvWithFallback("BYTEBOT_DESKTOP_VNC_URL", [
  "VNC_URL",
  "DESKTOP_VNC_URL",
]);

// Validate required environment variables
if (!BYTEBOT_AGENT_BASE_URL) {
  console.error(
    "[ERROR] Missing required environment variable for agent URL.",
  );
  console.error(
    "[ERROR] Please set one of the following environment variables:",
  );
  console.error(
    "  - BYTEBOT_AGENT_BASE_URL (recommended, e.g., http://bytebot-agent:9991)",
  );
  console.error("  - API_BASE_URL (legacy)");
  console.error("  - AGENT_URL (legacy)");
  console.error("  - BACKEND_URL (legacy)");
  console.error("  - PROXY_URL (legacy)");
  process.exit(1);
}

console.log(`[INFO] Agent URL configured: ${BYTEBOT_AGENT_BASE_URL}`);
if (BYTEBOT_DESKTOP_VNC_URL) {
  console.log(`[INFO] Desktop VNC URL configured: ${BYTEBOT_DESKTOP_VNC_URL}`);
} else {
  console.log(
    "[WARN] Desktop VNC URL not configured. VNC proxy will not be available.",
  );
}

const app = next({ dev, hostname, port });

app
  .prepare()
  .then(() => {
    const handle = app.getRequestHandler();
    const nextUpgradeHandler = app.getUpgradeHandler();

    const vncProxy = createProxyServer({ changeOrigin: true, ws: true });

    const expressApp = express();
    const server = createServer(expressApp);

    // WebSocket proxy for Socket.IO connections to backend
    const tasksProxy = createProxyMiddleware({
      target: BYTEBOT_AGENT_BASE_URL,
      ws: true,
      pathRewrite: { "^/api/proxy/tasks": "/socket.io" },
    });

    // Apply HTTP proxies
    expressApp.use("/api/proxy/tasks", tasksProxy);
    
    // Only set up VNC proxy if URL is configured
    if (BYTEBOT_DESKTOP_VNC_URL) {
      expressApp.use("/api/proxy/websockify", (req, res) => {
        console.log("Proxying websockify request");
        // Rewrite path
        const targetUrl = new URL(BYTEBOT_DESKTOP_VNC_URL!);
        req.url =
          targetUrl.pathname +
          (req.url?.replace(/^\/api\/proxy\/websockify/, "") || "");
        vncProxy.web(req, res, {
          target: `${targetUrl.protocol}//${targetUrl.host}`,
        });
      });
    } else {
      expressApp.use("/api/proxy/websockify", (req, res) => {
        res.status(503).json({
          error: "VNC proxy not configured",
          message: "BYTEBOT_DESKTOP_VNC_URL environment variable is not set",
        });
      });
    }

    // Handle all other requests with Next.js
    expressApp.all("*", (req, res) => handle(req, res));

    // Properly upgrade WebSocket connections
    server.on("upgrade", (request, socket, head) => {
      const { pathname } = new URL(
        request.url!,
        `http://${request.headers.host}`,
      );

      if (pathname.startsWith("/api/proxy/tasks")) {
        return tasksProxy.upgrade(request, socket as any, head);
      }

      if (pathname.startsWith("/api/proxy/websockify")) {
        const targetUrl = new URL(BYTEBOT_DESKTOP_VNC_URL!);
        request.url =
          targetUrl.pathname +
          (request.url?.replace(/^\/api\/proxy\/websockify/, "") || "");
        console.log("Proxying websockify upgrade request: ", request.url);
        return vncProxy.ws(request, socket as any, head, {
          target: `${targetUrl.protocol}//${targetUrl.host}`,
        });
      }

      nextUpgradeHandler(request, socket, head);
    });

    server.listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
  })
  .catch((err) => {
    console.error("Server failed to start:", err);
    process.exit(1);
  });
