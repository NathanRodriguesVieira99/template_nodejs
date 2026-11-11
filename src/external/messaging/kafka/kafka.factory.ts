import { Kafka } from "@ousiaresearch/kafkajs";
import { KafkaConsumerAdapter } from "./consumers/kafka-consumer.adapter.ts";
import { KafkaProducerAdapter } from "./producers/kafka-producer.adapter.ts";
import { KafkaDeadLetterQueueAdapter } from "./producers/dead-letter-queue/kafka-dlq.adapter.ts";
import type { MessagingAdapters, MessagingConfig } from "../messaging.factory.ts";
import type { MessageConsumer } from "@/application/contracts/messaging/message-consumer.ts";
import type { MessageProducer } from "@/application/contracts/messaging/message-producer.ts";
import type { DeadLetterQueueProducer } from "./producers/dead-letter-queue/dead-letter-queue.ts";

export class KafkaFactory {
  static create({
    brokers,
    clientId,
    groupId,
    fromBeginning = false,
  }: MessagingConfig): MessagingAdapters {
    const kafka = new Kafka({ brokers, clientId });
    const producer = kafka.producer();
    const consumer = kafka.consumer({ groupId });
    const messageProducer: MessageProducer = new KafkaProducerAdapter({ producer });
    const deadLetterQueueProducer: DeadLetterQueueProducer = new KafkaDeadLetterQueueAdapter({
      producer,
    });
    const messageConsumer: MessageConsumer = new KafkaConsumerAdapter({
      consumer,
      deadLetterQueueProducer,
      fromBeginning,
    });
    return { messageProducer, messageConsumer };
  }
}
