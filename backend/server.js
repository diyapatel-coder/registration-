// Warmth Quest backend entry point.
const config = require("./src/config");
const { createStore } = require("./src/db");
const { createApp } = require("./src/app");

const db = createStore();
const app = createApp(db);

app.listen(config.port, () => {
  console.log(`Warmth Quest running at http://localhost:${config.port}  (storage: ${db.kind})`);
});
