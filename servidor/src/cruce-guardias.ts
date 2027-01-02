// One entry per occupied town or post. Check the squares alongside each leg,
// then use the exact distance only for guards from those squares.
export interface Watch {
  owner: string;
  place: number;
  since: number;
  x: number;
  y: number;
}
export class WatchGrid {
  private readonly bucket = new Map<string, Set<Watch>>();
  private readonly guards = new Map<number, Watch>();
  private readonly owners = new Map<string, Set<number>>();
  private readonly side: number;
  constructor(radius: number, rows: Watch[]) {
    this.side = radius * 2;
    for (const g of rows) {
      this.add(g);
    }
  }
  private key(x: number, y: number) {
    return `${Math.floor(x / this.side)},${Math.floor(y / this.side)}`;
  }
  get(place: number) {
    return this.guards.get(place);
  }
  places(owner: string) {
    return [...(this.owners.get(owner) ?? [])];
  }
  remove(place: number) {
    const g = this.get(place);
    if (!g) {
      return;
    }
    this.guards.delete(place);
    this.bucket.get(this.key(g.x, g.y))?.delete(g);
    this.owners.get(g.owner)?.delete(place);
  }
  add(g: Watch) {
    this.remove(g.place);
    this.guards.set(g.place, g);
    const key = this.key(g.x, g.y);
    const square = this.bucket.get(key) ?? new Set<Watch>();
    this.bucket.set(key, square.add(g));
    const places = this.owners.get(g.owner) ?? new Set<number>();
    this.owners.set(g.owner, places.add(g.place));
  }
  near(route: number[]) {
    const found = new Set<Watch>();
    if (!this.guards.size) {
      return found;
    }
    const visited = new Set<string>();
    const visit = (x: number, y: number) => {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = this.key(x + dx * this.side, y + dy * this.side);
          if (visited.has(key)) {
            continue;
          }
          visited.add(key);
          for (const guard of this.bucket.get(key) ?? []) {
            found.add(guard);
          }
        }
      }
    };
    visit(route[0], route[1]);
    for (let i = 3; i < route.length; i += 3) {
      const x = route[i - 3],
        y = route[i - 2],
        dx = route[i] - x,
        dy = route[i + 1] - y;
      const n = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / this.side)
      );
      for (let j = 1; j <= n; j++) {
        visit(x + (dx * j) / n, y + (dy * j) / n);
      }
    }
    return found;
  }
}
