// Expo resolves "@nyc-tron/spatial-quest" in app.json plugins to this file.
// The plugin itself is compiled ESM in dist/plugin.js (source: src/plugin.ts);
// Node 22.12+ loads it through require().
module.exports = require("./dist/plugin.js").default;
