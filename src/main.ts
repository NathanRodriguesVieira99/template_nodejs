import "./external/observability/instrumentation.ts";
import logger from "./external/observability/logger.ts";
import { FastifyAdapter } from "./external/http/fastify.adapter.ts";
import { PGPromiseAdapter } from "./external/database/pg-promise.adapter.ts";
import { KafkaProducerAdapter } from "./external/messaging/kafka/kafka-producer.adapter.ts";
import { KafkaConsumerAdapter } from "./external/messaging/kafka/kafka-consumer.adapter.ts";
import type { HttpServer } from "./application/ports/http/http-server.ts";
import type { DatabaseConnection } from "./application/ports/database/database-connection.ts";
import type { MessageProducer } from "./application/ports/messaging/message-producer.ts";
import type { MessageConsumer } from "./application/ports/messaging/message-consumer.ts";

const messageProducer: MessageProducer = new KafkaProducerAdapter({
  brokers: [String(process.env.KAFKA_BROKER)],
  clientId: "clientId",
});
await messageProducer.connect();

const messageConsumer: MessageConsumer = new KafkaConsumerAdapter({
  brokers: [String(process.env.KAFKA_BROKER)],
  groupId: "groupId",
  clientId: "clientId",
});
await messageConsumer.connect();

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
