import logger from "../../observability/logger.ts";
import { Kafka, type Consumer, type KafkaMessage, type Producer } from "@ousiaresearch/kafkajs";
import type { Message } from "@/application/messages/message.ts";
import type { MessageConsumer } from "@/application/ports/messaging/message-consumer.ts";

type KafkaConsumerOptions = {
  brokers: string[];
  clientId: string;
  groupId: string;
  fromBeginning?: boolean;
};

export class KafkaConsumerAdapter implements MessageConsumer {
  private readonly consumer: Consumer;
  private readonly dlqProducer: Producer;
  private readonly fromBeginning: boolean;

  constructor({ brokers, clientId, groupId, fromBeginning = false }: KafkaConsumerOptions) {
    const kafka = new Kafka({ brokers, clientId });
    this.consumer = kafka.consumer({ groupId });
    this.dlqProducer = kafka.producer();
    this.fromBeginning = fromBeginning;
  }

  async connect(): Promise<void> {
    await this.consumer.connect();
    await this.dlqProducer.connect();
    logger.info("Kafka Consumer connected");
  }

  async consume<Payload>(
    name: string,
    handler: (consumedMessage: Message<Payload>) => Promise<void>,
  ): Promise<void> {
    await this.consumer.subscribe({ topic: name, fromBeginning: this.fromBeginning });
    await this.consumer.run({
      eachMessage: async ({ topic, partition, message: rawMessage }) => {
        if (!rawMessage.value) return;
        try {
          const consumedMessage: Message<Payload> = this.deserializeMessage(
            rawMessage.value.toString(),
          );
          await handler(consumedMessage);
        } catch (error) {
          try {
            await this.sendMessageToDLQ(topic, rawMessage, partition, error);
            logger.error(
              { topic, partition, offset: rawMessage.offset },
              "message handling failed, sent to Dead Letter Queue",
            );
          } catch (dlqError) {
            logger.error(
              {
                topic,
                partition,
                offset: rawMessage.offset,
                error: String(error),
                dlqError: String(dlqError),
              },
              "Failed to publish message to Dead Letter Queue",
            );
            throw dlqError;
          }
        }
      },
    });
  }

  async disconnect(): Promise<void> {
    await this.consumer.disconnect();
    await this.dlqProducer.disconnect();
    logger.info("Message Broker connection closed");
  }

  private deserializeMessage<Payload>(rawMessage: string): Message<Payload> {
    const parsedMessage = JSON.parse(rawMessage);
    return { ...parsedMessage, occurredAt: new Date(parsedMessage.occurredAt) };
  }

  private async sendMessageToDLQ(
    topic: string,
    rawMessage: KafkaMessage,
    partition: number,
    error: unknown,
  ): Promise<void> {
    await this.dlqProducer.send({
      topic: `${topic}.dlq`,
      messages: [
        {
          key: rawMessage.key,
          value: rawMessage.value,
          headers: {
            ...rawMessage.headers,
            "dlq.original-topic": topic,
            "dlq.original-partition": String(partition),
            "dlq.original-offset": rawMessage.offset,
            "dlq.error": String(error),
          },
        },
      ],
    });
  }
}
