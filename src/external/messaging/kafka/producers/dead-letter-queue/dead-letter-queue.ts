import type { KafkaMessage } from "@ousiaresearch/kafkajs";

export type DeadLetterQueueRecord = {
  topic: string;
  partition: number;
  message: KafkaMessage;
  error: unknown;
};

export interface DeadLetterQueueProducer {
  produce({ topic, partition, message, error }: DeadLetterQueueRecord): Promise<void>;
}
