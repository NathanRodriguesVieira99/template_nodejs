import { KafkaFactory } from "./kafka/kafka.factory.ts";
import type { MessageProducer } from "@/application/contracts/messaging/message-producer.ts";
import type { MessageConsumer } from "@/application/contracts/messaging/message-consumer.ts";

export type MessageBroker = "KAFKA";

export type MessagingConfig = {
  brokers: string[];
  clientId: string;
  groupId: string;
  fromBeginning?: boolean;
};

export type MessagingAdapters = {
  messageConsumer: MessageConsumer;
  messageProducer: MessageProducer;
};

export interface IMessagingFactory {
  create(type: MessageBroker, config: MessagingConfig): MessagingAdapters;
}

export class MessagingFactory implements IMessagingFactory {
  create(type: MessageBroker, config: MessagingConfig): MessagingAdapters {
    if (type === "KAFKA") return KafkaFactory.create(config);
    throw new Error(`Message Broker ${type} unavailable `);
  }
}
