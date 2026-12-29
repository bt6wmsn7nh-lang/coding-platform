"use strict";
const path = require("path");
const { ROOT_DIR, VERSION } = require("./config");
const { resolvePublicFile, sendFile } = require("./static");

// Clean-path shortcuts into the hash-routed app.
const REDIRECTS = {
  "/status": "/#/status",
  "/status/": "/#/status",
  "/adminpanelcodequest": "/#/adminpanelcodequest",
  "/adminpanelcodequest/": "/#/adminpanelcodequest",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function handleRequest(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { ok: false, error: "method not allowed" });
  }
  let urlPath;
  try {
    urlPath = new URL(req.url, "http://localhost").pathname;
  } catch (e) {
    return sendJson(res, 400, { ok: false, error: "bad request" });
  }

  // Health checks (Render healthCheckPath, uptime monitors).
  if (urlPath === "/healthz" || urlPath === "/api/health") {
    return sendJson(res, 200, { ok: true, app: "Coding Platform", version: VERSION });
  }
  if (REDIRECTS[urlPath]) {
    res.writeHead(302, { Location: REDIRECTS[urlPath], "Cache-Control": "no-store" });
    return res.end();
  }
  if (urlPath === "/") {
    return sendFile(req, res, path.join(ROOT_DIR, "index.html"));
  }

  if (urlPath === "/manifest.webmanifest") {
    return sendFile(req, res, path.join(ROOT_DIR, "manifest.webmanifest"));
  }
  const filePath = resolvePublicFile(urlPath);
  if (filePath) return sendFile(req, res, filePath);

  // Extensionless paths are app routes -> serve the shell (hash routing
  // takes over). Missing assets (with an extension) are a real 404.
  if (!path.extname(urlPath)) {
    return sendFile(req, res, path.join(ROOT_DIR, "index.html"));
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 Not Found");
}

module.exports = { handleRequest, REDIRECTS };
