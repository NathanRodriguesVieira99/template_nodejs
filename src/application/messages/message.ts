export interface Message<Payload = unknown> {
  id: string;
  name: string;
  payload: Payload;
  occurredAt: Date;
}
