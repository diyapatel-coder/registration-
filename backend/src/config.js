require("dotenv").config();

const list = (v) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  storage: (process.env.STORAGE || "local").toLowerCase(),
  localDbFile: process.env.LOCAL_DB_FILE || "./data/local-db.json",
  region: process.env.AWS_REGION || "us-east-1",
  table: process.env.DYNAMO_TABLE || "WarmthQuestPlayers",
  dynamoEndpoint: process.env.DYNAMO_ENDPOINT || undefined,
  corsOrigins: list(process.env.CORS_ORIGINS),
  maxSaveBytes: 50_000,
  gameName: "Warmth Quest: 7 Day Survival",
};
