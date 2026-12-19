// Creates the DynamoDB table once:  npm run create-table
const config = require("../src/config");
const {
  DynamoDBClient, CreateTableCommand, DescribeTableCommand, waitUntilTableExists,
} = require("@aws-sdk/client-dynamodb");

(async () => {
  const client = new DynamoDBClient({
    region: config.region,
    ...(config.dynamoEndpoint ? { endpoint: config.dynamoEndpoint } : {}),
  });
  try {
    await client.send(new DescribeTableCommand({ TableName: config.table }));
    console.log(`Table "${config.table}" already exists in ${config.region}. Nothing to do.`);
    return;
  } catch (e) {
    if (e.name !== "ResourceNotFoundException") throw e;
  }
  await client.send(new CreateTableCommand({
    TableName: config.table,
    AttributeDefinitions: [{ AttributeName: "playerId", AttributeType: "S" }],
    KeySchema: [{ AttributeName: "playerId", KeyType: "HASH" }],
    BillingMode: "PAY_PER_REQUEST", // no capacity to manage, near-zero cost for a game
  }));
  await waitUntilTableExists({ client, maxWaitTime: 60 }, { TableName: config.table });
  console.log(`Created table "${config.table}" in ${config.region}.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
