import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { KafkaContainer, type StartedKafkaContainer } from "@testcontainers/kafka";
import type { Message } from "@/application/messages/message.ts";
import type { MessageConsumer } from "@/application/contracts/messaging/message-consumer.ts";
import type { MessageProducer } from "@/application/contracts/messaging/message-producer.ts";
import { MessagingFactory } from "@/external/messaging/messaging.factory.ts";

let container: StartedKafkaContainer;
let producer: MessageProducer;
let sut: MessageConsumer;

beforeAll(async () => {
  container = await new KafkaContainer("confluentinc/cp-kafka:7.8.0").withKraft().start();
  const messagingFactory = new MessagingFactory();
  const { messageProducer, messageConsumer } = messagingFactory.create("KAFKA", {
    brokers: [String(process.env.KAFKA_BROKER)],
    clientId: `test-client-${randomUUID()}`,
    groupId: `test-group-${randomUUID()}`,
    fromBeginning: true,
  });
  producer = messageProducer;
  sut = messageConsumer;
  await producer.connect();
  await sut.connect();
});

afterAll(async () => {
  await producer.disconnect();
  await sut.disconnect();
  await container.stop();
});

it("should consume a message", async () => {
  const payload = { text: "Hello Kafka!" };
  const message: Message<typeof payload> = {
    id: randomUUID(),
    name: `test-topic-${randomUUID()}`,
    occurredAt: new Date(),
    payload,
  };
  const topic = message.name;
  const handler = async (consumedMessage: Message<typeof payload>) => {
    receivedMessage = consumedMessage;
  };
  let receivedMessage: Message<typeof payload> | undefined;
  await producer.produce<typeof payload>(message);
  await sut.consume<typeof payload>(topic, handler);
  await sleep(1000);
  expect(receivedMessage).toEqual(message);
}, 10000);
it.todo("should send messages to Dead Letter Queue", async () => {});
