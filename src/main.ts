import "./external/observability/instrumentation.ts";
import logger from "./external/observability/logger.ts";
import { FastifyAdapter } from "./external/http/fastify/fastify.adapter.ts";
import { PGPromiseAdapter } from "./external/database/postgresql/pg-promise.adapter.ts";
import { RedisAdapter } from "./external/cache/redis/redis.adapter.ts";
import { KafkaFactory } from "./external/messaging/kafka/kafka.factory.ts";
import type { HttpServer } from "./application/contracts/http/http-server.ts";
import type { DatabaseConnection } from "./application/contracts/database/database-connection.ts";
import type { Cache } from "./application/contracts/cache/cache.ts";

const { messageProducer, messageConsumer } = KafkaFactory.create({
  brokers: [String(process.env.KAFKA_BROKER)],
  clientId: "clientId",
  groupId: "groupId",
});
await messageProducer.connect();
await messageConsumer.connect();

const cache: Cache = new RedisAdapter();

const databaseConnection: DatabaseConnection = new PGPromiseAdapter(
  String(process.env.DATABASE_URL),
);

const httpServer: HttpServer = new FastifyAdapter();
httpServer.listen(Number(process.env.PORT));

let isShuttingDown = false;
const gracefulShutdown = async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  try {
    await httpServer?.close();
    await messageConsumer?.disconnect();
    await databaseConnection?.close();
    await messageProducer?.disconnect();
  } catch (error: any) {
    logger.error(`Error on shutdown application: ${error.message}, stack: ${error.stack}`);
  }
};
process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);
