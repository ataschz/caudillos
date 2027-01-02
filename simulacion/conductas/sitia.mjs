// Besieges towns of others to keep them: camps, feeds the camp, storms if it is
// much stronger, and goes in when the town rises. What comes of it is counted
// in medidas/sitios.mjs.
import { clock, DAY, HOUR, rule } from "../mundo.mjs";
import { far, sum } from "../jugadores.mjs";

const FOOD = 0;
/** What they guess of a town from how big it looks: neighbours for each level
 * of its first buildings, and some soldiers more to be sure. */
const EACH = 8;
const SURE = 1.2;

export default {
  id: "sitia",
  what: "Sitia pueblos ajenos para quedárselos",
  ops: ["cerco"],
  chance: { liviano: 0.15, medio: 0.35, fuerte: 0.6 },
  async visit(p) {
    const sieges = p.now.cercos;
    // They cannot be closed until three days after the revision.
    if (!sieges || !(p.now.revision?.abre <= clock.now)) return;
    for (const s of sieges) {
      const camp = s.camps.find((c) => c.mio && !c.afuera);
      if (camp) return await tend(p, s, camp);
    }
    if (p.fighting() || p.now.shield > clock.now || p.rnd() > 0.5) return;
    const near = { ...(await p.map()) };
    const busy = new Set((near.sitios ?? []).map((s) => s.town));
    const tried = (p.memo.besieged ??= {});
    for (const t of p.towns) {
      const mine = p.spare(t, 0.15),
        men = sum(mine);
      if (men < rule(550, 0)) continue;
      const prey = near.towns
        .filter(
          ([id, , , city, , , user, , sheltered]) =>
            !city &&
            user &&
            user !== p.user &&
            !sheltered &&
            !busy.has(id) &&
            !(tried[id] > clock.now - 4 * DAY),
        )
        .map((place) => ({ place, d: far(t, place) }))
        // A circle asks for one soldier for so many neighbours.
        .filter(
          ({ place, d }) =>
            d < 30 &&
            Math.max(30, (place[7] * EACH) / rule(565, 0)) * SURE < men,
        )
        .sort((a, b) => a.d - b.d)[0];
      if (!prey) continue;
      const [id, x, y] = prey.place;
      tried[id] = clock.now;
      // As long as their mules and their store allow.
      for (const viveres of [48, 24, 12, 6, 0])
        if (
          await p.order("marchar", {
            hero: false,
            kind: "ataque",
            play: false,
            sitio: { hace: "sitiar" },
            town: t.id,
            troops: mine,
            viveres,
            x,
            y,
          })
        )
          return;
    }
  },
};

/** What somebody who camps does each time that they look. */
async function tend(p, s, camp) {
  const cerco = (que, more) =>
    p.order("cerco", { camp: camp.id, que, ...more });
  if (camp.oferta && !camp.oferta.mia) {
    // Most prefer the town, and some a fifth of what it makes.
    const good = camp.oferta.parte >= 0.2 && p.rnd() < 0.35;
    if (await cerco(good ? "aceptar" : "rechazar")) if (good) return;
  }
  const { campo = 0, come = 0, food = 0 } = camp.viveres ?? {};
  const each = Math.max(0, come - campo);
  const home = p.towns
    .filter((t) => t.res[FOOD] > 400)
    .sort((a, b) => b.res[FOOD] - a.res[FOOD])[0];
  const sent = p.now.marches.some((m) => m.cerco === "vianda");
  if (each && food / each < 24 && home && !sent) {
    const send = Math.floor(Math.min(each * 36, home.res[FOOD] / 2));
    if (send > 0) await cerco("vianda", { food: send, town: home.id });
  }
  const strong = s.fuerza > 2 * s.hace;
  if (s.etapa === "cerco" && strong && !s.peleando && !s.asalto)
    if (!(p.memo.stormed > clock.now - 12 * HOUR)) {
      p.memo.stormed = clock.now;
      await cerco("asaltar", { hero: false, play: false });
    }
}
