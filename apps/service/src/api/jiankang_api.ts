import type { FastifyInstance } from "fastify";

export async function zhuce_jiankang_api(app: FastifyInstance) {
  app.get("/api/v1/health", async () => ({
    ok: true,
    service: "token-fenpei-service",
    version: "0.1.0",
    localOnly: true,
    time: new Date().toISOString(),
  }));
}
