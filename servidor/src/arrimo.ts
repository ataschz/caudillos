import { rule } from "./motor";
import type { Host } from "./pueblos";

// Soldiers who go to defend the town of somebody of their faction that did not
// ask for them. They eat only what they brought: see Guests in auxilio.ts. Here
// is who does not want them, and how often they may be sent.

/** Those who take nobody that they did not ask for. And each time that somebody
 * sent soldiers to a town, or had them sent back from it. */
export const VOLUNTEERING = `
CREATE TABLE IF NOT EXISTS tranquera (owner TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS arrimo (owner TEXT NOT NULL, host TEXT NOT NULL, town INTEGER NOT NULL, back INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS arrimo_owner ON arrimo (owner, town);
CREATE INDEX IF NOT EXISTS arrimo_host ON arrimo (host);`;

const HOUR = 3_600_000;
const DAY = 24;

interface Place {
  id: number;
  owner: string | null;
}

export class Volunteers {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  private span(hours: number) {
    return Math.round((hours * HOUR) / this.host.haste);
  }

  /** Whether somebody takes soldiers that they did not ask for. */
  isOpen(owner: string | null) {
    return !this.host.rows("SELECT 1 FROM tranquera WHERE owner=?", owner)
      .length;
  }

  open(owner: string, isOpen: boolean) {
    this.host.write(
      isOpen
        ? "DELETE FROM tranquera WHERE owner=?"
        : "INSERT OR IGNORE INTO tranquera (owner) VALUES (?)",
      owner
    );
  }

  /** What stops somebody from sending more to a town, or nothing. */
  objection(owner: string, { id, owner: host }: Place, now: number) {
    const count = (back: number, hours: number) =>
      this.host.rows<{ n: number }>(
        "SELECT COUNT(*) AS n FROM arrimo WHERE owner=? AND town=? AND host=? AND back=? AND at>?",
        owner,
        id,
        host,
        back,
        now - this.span(hours)
      )[0].n;
    if (count(1, rule(345))) {
      return "Hace poco te mandaron la tropa de vuelta. Esperá un día para mandar más.";
    }
    return count(0, DAY) >= rule(344)
      ? `Ya mandaste tropa ${rule(344)} veces en un día a ese pueblo. Probá más tarde.`
      : "";
  }

  /** Some left for a town, or were sent back from it. */
  jot(owner: string, { id, owner: host }: Place, back: boolean, now: number) {
    this.host.write(
      "DELETE FROM arrimo WHERE at<=?",
      now - this.span(Math.max(DAY, rule(345)))
    );
    this.host.write(
      "INSERT INTO arrimo (owner,host,town,back,at) VALUES (?,?,?,?,?)",
      owner,
      host,
      id,
      Number(back),
      now
    );
  }

  forget(id: string) {
    this.host.write("DELETE FROM tranquera WHERE owner=?", id);
    this.host.write("DELETE FROM arrimo WHERE owner=?1 OR host=?1", id);
  }
}
