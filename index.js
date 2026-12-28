"use strict";
/* Coding Platform - main entry point.
 *
 * This is the file hosts run:  node index.js   (or: npm start)
 * Render / Railway / Fly.io / Heroku / a VPS all start here. It serves the
 * app in public/ (index.html shell + css/ + js/ modules) with a zero-
 * dependency Node http server - no npm install needed, nothing to build.
 *
 * GitHub Pages cannot run Node, so Pages uses the tiny root index.html
 * redirect into public/ instead. Same app either way.
 *
 * Env: PORT (host sets this; default 3000), HOST (default 0.0.0.0).
 */
const http = require("http");
const { PORT, HOST, VERSION } = require("./server/config");
const { handleRequest } = require("./server/routes");

const server = http.createServer(handleRequest);

server.listen(PORT, HOST, () => {
  console.log(`Coding Platform ${VERSION} listening on http://${HOST}:${PORT}/`);
  console.log("Serving public/ - health check at /healthz");
});

// Clean shutdown so hosts can restart/deploy without dropping requests.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}

module.exports = server;
