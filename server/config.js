"use strict";
const path = require("path");

module.exports = {
  VERSION: "v2.43.0",
  // Hosts (Render etc.) inject PORT; 3000 is the local default.
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || "0.0.0.0",
  PUBLIC_DIR: path.join(__dirname, "..", "public"),
  ROOT_DIR: path.join(__dirname, ".."),
};
