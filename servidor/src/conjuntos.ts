// Accounts behind one device or one network, and the pacts inside each group:
// two of them may be the same person signing with themselves. The team only sees
// it. What marks each group, and who the accounts are, stays here.

export interface Shared {
  caudillo: string | null;
  faction: number | null;
  id: string;
  joined: number;
  kind: string;
  mark: string;
  minutes: number;
  name: string;
  orders: number;
}

export interface Signed {
  a: string;
  b: string;
  /** Or else there is only a tribute, or what was paid in a siege. */
  pact: boolean;
  /** Goods that one paid the other to end a siege. */
  siege?: number;
  since: number;
  tribute?: { payer: string; share: number; since: number; took: number };
}
interface Group {
  kind: string;
  /** Their names, by account. */
  names: Map<string, string>;
  people: object[];
}

export function together(rows: Shared[], pacts: Signed[]) {
  const groups = new Map<string, Group>();
  for (const { id, kind, mark, ...one } of rows) {
    const key = `${kind}:${mark}`;
    const group: Group = groups.get(key) ?? {
      kind,
      names: new Map(),
      people: [],
    };
    group.people.push(one);
    group.names.set(id, one.name);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ kind, names, people }) => ({
    kind,
    pacts: pacts
      .filter(({ a, b }) => names.has(a) && names.has(b))
      .map(({ a, b, pact, siege, since, tribute }) => ({
        between: [names.get(a), names.get(b)],
        pact,
        since,
        ...(siege ? { siege } : {}),
        tribute: tribute && { ...tribute, payer: names.get(tribute.payer) },
      })),
    people,
  }));
}
