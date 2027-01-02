import type { Host } from "./pueblos";

// What each caudillo set going and how it ended: works, soldiers, whatever the
// smithy makes and marches. It is kept among the reports, with a kind of its own
// that is never told as one, so the world needs no other table. Nothing in the
// game looks at it. See docs/registro.md.

const LOG = "registro";
/** What a query needs to leave these rows out, or to take only them. */
export const NO_LOG = `data->>'kind'<>'${LOG}'`;
const ONLY_LOG = `data->>'kind'='${LOG}'`;
/** Marches are many more than works, and must not push them out. */
const KEPT = { march: 30, work: 40 };

type Group = keyof typeof KEPT;
/** What is known of a work or of a march when it is asked for. */
interface Task {
  /** Its number, in the table of works or in that of marches. */
  id: number;
  /** The town that asked for it. */
  place: string;
  /** When it begins. Unknown for what began before there was a log. */
  start?: number;
  town: number;
  /** The kind of work or of march. */
  type: string;
  [more: string]: unknown;
}
export interface Entry extends Task {
  /** It did not get to its end. */
  cut?: boolean;
  end?: number;
  group: Group;
}

export class Log {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  begin(owner: string, group: Group, task: Task) {
    this.keep(owner, { ...task, group });
  }

  /** It ended, or was `cut` before its time. If it began before there was a log,
   * `task` says what is known of it. */
  finish(
    owner: string,
    group: Group,
    task: Task,
    { at, cut }: { at: number; cut?: boolean }
  ) {
    const row = this.find(owner, group, task.id);
    if (!row) {
      this.keep(owner, { ...task, cut, end: at, group });
      return;
    }
    this.host.write(
      "UPDATE report SET data=? WHERE id=?",
      JSON.stringify({ ...JSON.parse(row.data), cut, end: at }),
      row.id
    );
  }

  /** A work that waited for another one begins at another time. */
  move(owner: string, id: number, start: number) {
    const row = this.find(owner, "work", id);
    if (row) {
      this.host.write(
        "UPDATE report SET data=json_set(data,'$.start',?) WHERE id=?",
        start,
        row.id
      );
    }
  }

  /** Newest first. */
  of(owner: string): Entry[] {
    return this.host
      .rows<{ data: string }>(
        `SELECT data FROM report WHERE owner=? AND ${ONLY_LOG} ORDER BY id DESC`,
        owner
      )
      .map(({ data }) => {
        const { kind: _, ...entry } = JSON.parse(data);
        return entry;
      });
  }

  private find(owner: string, group: Group, id: number) {
    return this.host.rows<{ data: string; id: number }>(
      `SELECT id, data FROM report WHERE owner=? AND ${ONLY_LOG} AND data->>'group'=? AND data->>'id'=?`,
      owner,
      group,
      id
    )[0];
  }

  private keep(owner: string, entry: Entry) {
    this.host.write(
      // Already seen: it never counts as news.
      "INSERT INTO report (owner,at,data,seen) VALUES (?,?,?,1)",
      owner,
      entry.end ?? entry.start ?? 0,
      JSON.stringify({ ...entry, kind: LOG })
    );
    const mine = `FROM report WHERE owner=?1 AND ${ONLY_LOG} AND data->>'group'=?2`;
    this.host.write(
      `DELETE ${mine} AND id NOT IN (SELECT id ${mine} ORDER BY id DESC LIMIT ?3)`,
      owner,
      entry.group,
      KEPT[entry.group]
    );
  }
}
