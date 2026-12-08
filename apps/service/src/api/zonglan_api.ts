import type { FastifyInstance } from "fastify";
import { chaxun_zonglan } from "../zonglan_fuwu.js";

export async function zhuce_zonglan_api(app: FastifyInstance) {
  app.get("/api/v1/overview", async () => chaxun_zonglan());
}
