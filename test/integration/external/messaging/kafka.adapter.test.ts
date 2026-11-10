import { randomUUID } from "node:crypto";
import { KafkaContainer, StartedKafkaContainer } from "@testcontainers/kafka";
import { KafkaProducerAdapter } from "@/external/messaging/kafka/kafka-producer.adapter.ts";
import { KafkaConsumerAdapter } from "@/external/messaging/kafka/kafka-consumer.adapter.ts";
import type { Message } from "@/application/messages/message.ts";
import type { MessageProducer } from "@/application/ports/messaging/message-producer.ts";
import type { MessageConsumer } from "@/application/ports/messaging/message-consumer.ts";

let container: StartedKafkaContainer;
let broker: string;
let producer: MessageProducer;

beforeAll(async () => {
  container = await new KafkaContainer("confluentinc/cp-kafka:7.8.0").withKraft().start();
  broker = String(process.env.KAFKA_BROKER);
  producer = new KafkaProducerAdapter({
    brokers: [String(broker)],
    clientId: `test-clientId-producer`,
  });
  await producer.connect();
});

afterAll(async () => {
  await producer.disconnect();
  await container.stop();
});

const buildMessage = <Payload>(topic: string, payload: Payload): Message<Payload> => ({
  id: randomUUID(),
  name: topic,
  occurredAt: new Date(),
  payload,
});

const newKafkaConsumer = (label: string) => {
  return new KafkaConsumerAdapter({
    brokers: [String(broker)],
    clientId: `test-clientId-${label}`,
    groupId: `test-groupId-${label}-${randomUUID()}`,
    fromBeginning: true,
  });
};

const waitForMessage = async <Payload>(
  consumer: MessageConsumer,
  topic: string,
  matcher?: (message: Message<Payload>) => boolean,
): Promise<Message<Payload>> => {
  return await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out waiting for message on topic "${topic}"`));
    }, 15_000);
    consumer
      .consume<Payload>(topic, async (message) => {
        if (!matcher || matcher(message)) {
          clearTimeout(timeout);
          resolve(message);
        }
      })
      .catch((error) => {
        clearTimeout(timeout);
        reject(error);
      });
  });
};

describe("KafkaConsumerAdapter & KafkaProducerAdapter", () => {
  it("should produce & consume a message", async () => {
    const happyPathConsumer = newKafkaConsumer("happy-path");
    await happyPathConsumer.connect();
    try {
      const payload = { id: randomUUID(), username: "fake name", age: 21 };
      const message = buildMessage(`test-topic-${randomUUID()}`, payload);
      const topic = message.name;
      const receivedMessage = waitForMessage<typeof payload>(happyPathConsumer, topic);
      await producer.produce(message);
      expect(await receivedMessage).toEqual(message);
    } finally {
      await happyPathConsumer.disconnect();
    }
  });
  it("should send failing messages to Dead Letter Queue", async () => {
    const dlqFailingConsumer = newKafkaConsumer("dlq-failing");
    const dlqConsumer = newKafkaConsumer("dlq-inspector");
    await dlqFailingConsumer.connect();
    await dlqConsumer.connect();
    try {
      const payload = { reason: "error" };
      const message = buildMessage(`test-topic-dlq-${randomUUID()}`, payload);
      const topic = message.name;
      const marker = buildMessage(`${topic}.dlq`, payload);
      await producer.produce(marker);
      await producer.produce(message);
      const deadLetterQueue = waitForMessage<typeof payload>(
        dlqConsumer,
        `${topic}.dlq`,
        (consumedMessage) => consumedMessage.id !== marker.id,
      );
      await dlqFailingConsumer.consume<typeof payload>(topic, async () => {
        throw new Error("handler error");
      });
      expect(await deadLetterQueue).toEqual(message);
    } finally {
      await dlqFailingConsumer.disconnect();
      await dlqConsumer.disconnect();
    }
  });
});
