import type { FastifyInstance } from "fastify";
import { duqu_rizhi } from "../rizhi.js";

export async function zhuce_rizhi_api(app: FastifyInstance) {
  app.get("/api/v1/logs", async () => ({ items: await duqu_rizhi(100) }));
}
