"use strict";
const fs = require("fs");
const path = require("path");
const { PUBLIC_DIR } = require("./config");
const { contentType } = require("./mime");

// Resolve a URL path to a file inside public/, or null if it escapes
// public/ (path traversal) or is not a regular file.
function resolvePublicFile(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch (e) { return null; }
  const rel = decoded.replace(/^\/+/, "").replace(/^public\//, "");
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) return null;
  try {
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      const index = path.join(filePath, "index.html");
      return fs.existsSync(index) ? index : null;
    }
    return stat.isFile() ? filePath : null;
  } catch (e) {
    return null;
  }
}

function sendFile(req, res, filePath) {
  const isHtml = filePath.endsWith(".html");
  res.writeHead(200, {
    "Content-Type": contentType(filePath),
    // Shell always fresh so new versions show up; assets cache 1 hour.
    "Cache-Control": isHtml ? "no-cache" : "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // No X-Frame-Options on purpose: the Lumiblox launcher embeds
    // CodeQuest in an iframe, so framing must stay allowed.
  });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(filePath).pipe(res);
}

module.exports = { resolvePublicFile, sendFile };
