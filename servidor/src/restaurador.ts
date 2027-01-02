import type { SqlStorageValue } from "@cloudflare/workers-types";
import { rule } from "./motor";

// The last third of the season. From the murder of Quiroga on, the faction that
// goes first holds the place that Rosas had: the customs are theirs. Whoever is
// of another one may join the Coalition against it. Those who do cannot attack
// each other, and there is no way back while the same faction goes first.
export const PACT =
  "CREATE TABLE IF NOT EXISTS pacto (owner TEXT PRIMARY KEY, faction INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;";
/** Points are only added up again after this long. */
const FRESH = 60_000;

interface Someone {
  id: string;
  leader: { faction: number };
}
interface Host {
  day: (now: number) => number;
  first: (now: number) => number | undefined;
  rows: <T>(query: string, ...values: SqlStorageValue[]) => T[];
  write: (query: string, ...values: SqlStorageValue[]) => void;
}

export class Reign {
  private readonly host: Host;
  private known:
    | { at: number; faction: number | undefined; names?: string[] }
    | undefined;
  /** Against which faction each one swore. */
  private oaths: Map<string, number> | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  drop() {
    this.known = undefined;
    this.oaths = undefined;
  }

  /** The faction that goes first, while that means something. */
  faction(now: number) {
    if (rule(80, this.host.day(now)) !== 1) {
      return;
    }
    if (!this.known || now - this.known.at > FRESH) {
      this.known = { at: now, faction: this.host.first(now) };
    }
    return this.known.faction;
  }

  /** Nobody fights any more. */
  over(now: number) {
    return rule(80, this.host.day(now)) === 2;
  }

  private sworn() {
    this.oaths ??= new Map(
      this.host
        .rows<{ faction: number; owner: string }>(
          "SELECT owner, faction FROM pacto"
        )
        .map((oath) => [oath.owner, oath.faction])
    );
    return this.oaths;
  }

  /** An oath against a faction that no longer goes first means nothing. */
  joined({ id, leader }: Someone, now: number) {
    const first = this.faction(now);
    return (
      first !== undefined &&
      first !== leader.faction &&
      this.sworn().get(id) === first
    );
  }

  /** Whether two caudillos are in the Coalition together. */
  allied(a: Someone, b: Someone, now: number) {
    return this.joined(a, now) && this.joined(b, now);
  }

  join({ id }: Someone, against: number, now: number) {
    this.host.write(
      "INSERT INTO pacto (owner,faction,at) VALUES (?1,?2,?3) ON CONFLICT(owner) DO UPDATE SET faction=?2, at=?3",
      id,
      against,
      now
    );
    this.drop();
  }

  forget(owner: string) {
    this.host.write("DELETE FROM pacto WHERE owner=?", owner);
    this.drop();
  }

  /** What the pulpería takes into account: 1 has the customs, 2 pays them. */
  customs({ leader }: Someone, now: number) {
    const first = this.faction(now);
    if (first === undefined) {
      return 0;
    }
    return first === leader.faction ? 1 : 2;
  }

  /** Who is in the Coalition now, by name. */
  members(now: number) {
    const first = this.faction(now);
    if (first === undefined || !this.known) {
      return [];
    }
    this.known.names ??= this.host
      .rows<{ user: string }>(
        "SELECT user FROM pacto JOIN player ON player.id=pacto.owner WHERE pacto.faction=?1 AND json_extract(leader,'$.faction')<>?1 ORDER BY pacto.at",
        first
      )
      .map(({ user }) => user);
    return this.known.names;
  }
}
