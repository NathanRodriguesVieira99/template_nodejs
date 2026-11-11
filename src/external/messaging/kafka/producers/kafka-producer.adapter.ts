import logger from "../../../observability/logger.ts";
import type { Producer } from "@ousiaresearch/kafkajs";
import type { Message } from "@/application/messages/message.ts";
import type { MessageProducer } from "@/application/contracts/messaging/message-producer.ts";

export class KafkaProducerAdapter implements MessageProducer {
  constructor(private readonly producer: Producer) {}

  async connect(): Promise<void> {
    await this.producer.connect();
    logger.info("Kafka Producer connected");
  }

  async produce<Payload>(message: Message<Payload>): Promise<void> {
    const topic = message.name;
    const messages = [{ key: message.id, value: this.serializeMessage(message) }];
    await this.producer.send({ topic, messages });
  }

  async disconnect(): Promise<void> {
    await this.producer.disconnect();
    logger.info("Kafka Producer connection closed");
  }

  private serializeMessage<Payload>(message: Message<Payload>): string {
    return JSON.stringify(message);
  }
}
