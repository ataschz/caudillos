// What is exchanged, at what price, and what the outposts charge.
import { sum } from "../jugadores.mjs";

const NAMES = ["alimento", "madera", "oro", "piedra", "cueros"];
export default {
  id: "comercio",
  what: "Tratos por producto, precio y peajes",
  begin({ world: { db } }) {
    // What an outpost keeps only grows when somebody pays.
    const total = (row) =>
      `(SELECT coalesce(sum(value),0) FROM json_each(${row}.chest))`;
    db.exec(`CREATE TEMP TABLE cobro (n REAL);
      CREATE TEMP TRIGGER cobra AFTER UPDATE OF chest ON main.post WHEN NEW.kind=2 AND ${total("NEW")}>${total("OLD")} BEGIN
        INSERT INTO cobro VALUES (${total("NEW")}-${total("OLD")});
      END;`);
  },
  day({ world }) {
    const deals = world.deals ?? [];
    world.deals = [];
    const goods = {};
    const note = (what, n, price) => {
      const name = NAMES[what] ?? `producto ${what}`;
      const g = (goods[name] ??= { volumen: 0, tratos: 0, precios: 0 });
      g.volumen += n;
      g.tratos++;
      g.precios += price;
    };
    // The price of something is what was given for each unit of it.
    for (const d of deals) {
      note(d.give, d.given, d.asked / d.given);
      note(d.ask, d.asked, d.given / d.asked);
    }
    const tolls = world.all("SELECT n FROM cobro").map((r) => r.n);
    world.db.exec("DELETE FROM cobro");
    return {
      tratos: deals.length,
      productos: goods,
      peajes: tolls.length,
      cobrado: Math.round(sum(tolls)),
    };
  },
};
