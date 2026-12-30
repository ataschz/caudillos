import { DurableObject } from "cloudflare:workers";

// Keep the existing SQLite object and its data without processing pending replies.
export class Memoria extends DurableObject {}

export default {
  // Ignore even a late cron event or a deploy with CAUDI_PRENDIDO=si.
  async scheduled() {},
};
