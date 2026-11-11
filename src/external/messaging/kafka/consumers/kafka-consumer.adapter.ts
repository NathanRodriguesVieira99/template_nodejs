import logger from "../../../observability/logger.ts";
import type { Consumer } from "@ousiaresearch/kafkajs";
import type { Message } from "@/application/messages/message.ts";
import type { DeadLetterQueueProducer } from "../producers/dead-letter-queue/dead-letter-queue.ts";
import type { MessageConsumer } from "@/application/contracts/messaging/message-consumer.ts";

type KafkaConsumerOptions = {
  consumer: Consumer;
  deadLetterQueueProducer: DeadLetterQueueProducer;
  fromBeginning?: boolean;
};

export class KafkaConsumerAdapter implements MessageConsumer {
  private readonly consumer: Consumer;
  private readonly deadLetterQueueProducer: DeadLetterQueueProducer;
  private readonly fromBeginning: boolean;

  constructor({ consumer, deadLetterQueueProducer, fromBeginning = false }: KafkaConsumerOptions) {
    this.consumer = consumer;
    this.deadLetterQueueProducer = deadLetterQueueProducer;
    this.fromBeginning = fromBeginning;
  }

  async connect(): Promise<void> {
    await this.consumer.connect();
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
            await this.deadLetterQueueProducer.produce({
              topic,
              partition,
              message: rawMessage,
              error,
            });
            logger.warn(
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
    logger.info("Kafka Consumer connection closed");
  }

  private deserializeMessage<Payload>(message: string): Message<Payload> {
    const parsedMessage = JSON.parse(message);
    return { ...parsedMessage, occurredAt: new Date(parsedMessage.occurredAt) };
  }
}
