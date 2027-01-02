import { env } from "cloudflare:workers";

// The clock of the test world, which may be ahead of the real one. It has to be
// the first thing that runs, before any other file asks what time it is.

/** How far ahead it is, in milliseconds. */
export const ahead =
  Number((env as { PRUEBA_RELOJ?: string }).PRUEBA_RELOJ) || 0;

const Real = Date;
if (ahead) {
  globalThis.Date = class extends Real {
    constructor(...when: unknown[]) {
      super(
        ...((when.length ? when : [Real.now() + ahead]) as [
          ConstructorParameters<typeof Real>[0],
        ])
      );
    }
    static now() {
      return Real.now() + ahead;
    }
  } as DateConstructor;
}

/** Cloudflare wakes an object up with the real clock. */
export const toReal = (t: number | Date) => Number(t) - ahead;
export const toWorld = (t: number | null) => (t === null ? null : t + ahead);
