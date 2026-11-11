import type { Message } from "@/application/messages/message.ts";

export interface MessageConsumer {
  connect(): Promise<void>;
  consume<Payload>(
    name: string,
    handler: (consumedMessage: Message<Payload>) => Promise<void>,
  ): Promise<void>;
  disconnect(): Promise<void>;
}
