const config = require("../config");

function createStore() {
  if (config.storage === "dynamo") {
    return require("./dynamo")({
      region: config.region,
      table: config.table,
      endpoint: config.dynamoEndpoint,
    });
  }
  return require("./localStore")(config.localDbFile);
}

module.exports = { createStore };
