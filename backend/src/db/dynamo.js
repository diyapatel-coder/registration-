// DynamoDB store. One table, partition key: playerId (String).
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand,
} = require("@aws-sdk/lib-dynamodb");
const { NotFoundError, VersionConflictError, UsernameTakenError } = require("../errors");

module.exports = function createDynamoStore({ region, table, endpoint }) {
  const client = new DynamoDBClient({ region, ...(endpoint ? { endpoint } : {}) });
  const doc = DynamoDBDocumentClient.from(client, {
    marshallOptions: { removeUndefinedValues: true },
  });
  const isCondFail = (e) => e && e.name === "ConditionalCheckFailedException";

  const getPlayer = async (id) => {
    const r = await doc.send(new GetCommand({ TableName: table, Key: { playerId: id } }));
    return r.Item || null;
  };

  return {
    kind: "dynamo",
    getPlayer,
    async createPlayer(item) {
      await doc.send(new PutCommand({
        TableName: table,
        Item: item,
        ConditionExpression: "attribute_not_exists(playerId)",
      }));
    },
    async saveState(id, { state, summary, expectedVersion }) {
      const hasExpected = expectedVersion !== undefined;
      try {
        const r = await doc.send(new UpdateCommand({
          TableName: table,
          Key: { playerId: id },
          UpdateExpression:
            "SET #state = :state, #day = :day, coins = :coins, updatedAt = :now, #ver = #ver + :one",
          ConditionExpression: hasExpected
            ? "attribute_exists(playerId) AND #ver = :expected"
            : "attribute_exists(playerId)",
          ExpressionAttributeNames: { "#state": "state", "#day": "day", "#ver": "version" },
          ExpressionAttributeValues: {
            ":state": state, ":day": summary.day, ":coins": summary.coins,
            ":now": new Date().toISOString(), ":one": 1,
            ...(hasExpected ? { ":expected": expectedVersion } : {}),
          },
          ReturnValues: "ALL_NEW",
        }));
        return r.Attributes;
      } catch (e) {
        if (!isCondFail(e)) throw e;
        const cur = await getPlayer(id);
        if (!cur) throw new NotFoundError();
        throw new VersionConflictError(cur.version);
      }
    },
    // Usernames are claimed with a marker item (playerId "u#<name>") so no extra index is needed.
    async createAccount(item) {
      try {
        await doc.send(new PutCommand({
          TableName: table,
          Item: { playerId: "u#" + item.usernameKey, targetId: item.playerId },
          ConditionExpression: "attribute_not_exists(playerId)",
        }));
      } catch (e) { if (isCondFail(e)) throw new UsernameTakenError(); throw e; }
      await doc.send(new PutCommand({ TableName: table, Item: item, ConditionExpression: "attribute_not_exists(playerId)" }));
    },
    async getPlayerByUsername(key) {
      const r = await doc.send(new GetCommand({ TableName: table, Key: { playerId: "u#" + key } }));
      return r.Item ? getPlayer(r.Item.targetId) : null;
    },
    async setTokenHashes(id, hashes) {
      await doc.send(new UpdateCommand({ TableName: table, Key: { playerId: id },
        UpdateExpression: "SET tokenHashes = :h", ConditionExpression: "attribute_exists(playerId)", ExpressionAttributeValues: { ":h": hashes } }));
    },
    async resetState(id) {
      try {
        const r = await doc.send(new UpdateCommand({ TableName: table, Key: { playerId: id },
          UpdateExpression: "SET #state = :n, #day = :z, coins = :z, updatedAt = :now, #ver = #ver + :one",
          ConditionExpression: "attribute_exists(playerId)",
          ExpressionAttributeNames: { "#state": "state", "#day": "day", "#ver": "version" },
          ExpressionAttributeValues: { ":n": null, ":z": 0, ":now": new Date().toISOString(), ":one": 1 }, ReturnValues: "ALL_NEW" }));
        return r.Attributes;
      } catch (e) { if (isCondFail(e)) throw new NotFoundError(); throw e; }
    },
    async deletePlayer(id) {
      const p = await getPlayer(id);
      if (p && p.usernameKey) await doc.send(new DeleteCommand({ TableName: table, Key: { playerId: "u#" + p.usernameKey } }));
      await doc.send(new DeleteCommand({ TableName: table, Key: { playerId: id } }));
    },
  };
};
