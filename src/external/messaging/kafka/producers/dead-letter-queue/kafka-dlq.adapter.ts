import type { Producer } from "@ousiaresearch/kafkajs";
import type { DeadLetterQueueProducer, DeadLetterQueueRecord } from "./dead-letter-queue.ts";

type KafkaDeadLetterQueueProducer = {
  producer: Producer;
};

export class KafkaDeadLetterQueueAdapter implements DeadLetterQueueProducer {
  private readonly producer: Producer;

  constructor({ producer }: KafkaDeadLetterQueueProducer) {
    this.producer = producer;
  }

  async produce({ topic, partition, message, error }: DeadLetterQueueRecord): Promise<void> {
    await this.producer.send({
      topic: `${topic}.dlq`,
      messages: [
        {
          key: message.key,
          value: message.value,
          headers: {
            ...message.headers,
            "dlq.original-topic": topic,
            "dlq.original-partition": String(partition),
            "dlq.original-offset": message.offset,
            "dlq.error": String(error),
          },
        },
      ],
    });
  }
}
