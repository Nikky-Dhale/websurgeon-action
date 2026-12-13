#!/usr/bin/env node
const url = process.argv[2];

if (!url || url === "--help" || url === "-h") {
  console.log(`
🩺 WebSurgeon — AI-Readiness (GEO) & Security Audit CLI

Usage:
  npx websurgeon <website-url>

Example:
  npx websurgeon https://yoursite.com
`);
  process.exit(url ? 0 : 1);
}

process.env.INPUT_URL = url;
require("../index.js");
