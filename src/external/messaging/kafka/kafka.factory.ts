import { Kafka } from "@ousiaresearch/kafkajs";
import { KafkaProducerAdapter } from "./producers/kafka-producer.adapter.ts";
import { KafkaConsumerAdapter } from "./consumers/kafka-consumer.adapter.ts";
import { KafkaDeadLetterQueueAdapter } from "./producers/dead-letter-queue/kafka-dlq.adapter.ts";
import type { MessageProducer } from "@/application/contracts/messaging/message-producer.ts";
import type { MessageConsumer } from "@/application/contracts/messaging/message-consumer.ts";
import type { DeadLetterQueueProducer } from "./producers/dead-letter-queue/dead-letter-queue.ts";

type KafkaConfig = {
  brokers: string[];
  clientId: string;
  groupId: string;
  fromBeginning?: boolean;
};

type KafkaAdapters = {
  messageConsumer: MessageConsumer;
  messageProducer: MessageProducer;
};

export class KafkaFactory {
  static create({ brokers, clientId, groupId, fromBeginning = false }: KafkaConfig): KafkaAdapters {
    const kafka = new Kafka({ brokers, clientId });
    const producer = kafka.producer();
    const messageProducer: MessageProducer = new KafkaProducerAdapter(producer);
    const deadLetterQueueProducer: DeadLetterQueueProducer = new KafkaDeadLetterQueueAdapter(
      producer,
    );
    const messageConsumer: MessageConsumer = new KafkaConsumerAdapter({
      consumer: kafka.consumer({ groupId }),
      deadLetterQueueProducer,
      fromBeginning,
    });
    return { messageProducer, messageConsumer };
  }
}
