import type { Message } from "@/application/messages/message.ts";

export interface MessageProducer {
  connect(): Promise<void>;
  produce<Payload>(message: Message<Payload>): Promise<void>;
  disconnect(): Promise<void>;
}
