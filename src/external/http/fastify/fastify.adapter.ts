import fastify, { type FastifyInstance } from "fastify";
import fastifyCors from "@fastify/cors";
import logger from "@/external/observability/logger.ts";
import { Http, type HttpServer } from "@/application/contracts/http/http-server.ts";

export class FastifyAdapter implements HttpServer {
  private app: FastifyInstance;
  constructor() {
    this.app = fastify();
    this.app.register(fastifyCors, {
      methods: [...Http.methods],
      origin: true,
    });
  }

  listen(port: number): void {
    this.app.listen({ port });
    logger.info(`HTTP Server running on http://localhost:${port}`);
  }

  async close(): Promise<void> {
    await this.app?.close();
    logger.info("HTTP Server connection closed");
  }

  register(
    method: Http.Method,
    url: string,
    callback: (request: Http.Request) => Promise<Http.Response>,
  ): void {
    this.app.route({
      method,
      url,
      handler: async (request, reply) => {
        const input: Http.Request = {
          params: request.params,
          body: request.body,
        };
        try {
          const output = await callback(input);
          reply.status(output.status).send(output.body);
        } catch (error: any) {
          logger.error(error);
        }
      },
    });
  }
}
