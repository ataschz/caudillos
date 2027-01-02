// What somebody does when a town of theirs is besieged, or one of a friend: asks
// for help, goes out to fight if they can win, offers part of what they make, and
// goes to break the circle of a friend.
import { clock, DAY } from "../mundo.mjs";
import { far, sum } from "../jugadores.mjs";

export default {
  id: "resiste",
  what: "Se defiende de los sitios y ayuda a sus aliados",
  ops: ["cerco"],
  chance: { liviano: 0.7, medio: 0.9, fuerte: 1 },
  async visit(p) {
    for (const s of p.now.cercos ?? []) {
      if (s.propio) await hold(p, s);
      else if (s.amigo) await help(p, s);
    }
  },
};

/** What they are is only told to whoever can count them, and how many always. */
const strength = (camps) =>
  sum(camps.map((c) => (c.troops ? sum(c.troops.slice(0, 3)) : c.tropa)));
/** Whether an army of some town goes against a circle. */
async function break_(p, s, troops, t, enters) {
  return await p.order("marchar", {
    hero: false,
    kind: "ataque",
    play: false,
    sitio: { enters, hace: "romper" },
    town: t.id,
    troops,
    x: s.x,
    y: s.y,
  });
}

async function hold(p, s) {
  const t = p.town(s.town);
  const foes = s.camps.filter((c) => !c.mio);
  const them = strength(foes);
  const memo = ((p.memo.held ??= {})[s.town] ??= {});
  if (memo.since !== s.desde)
    Object.assign(memo, { asked: {}, since: s.desde });
  for (const other of p.towns)
    if (other.id !== s.town && !p.fighting()) {
      const mine = p.spare(other, 0.1);
      if (sum(mine) > 1.15 * them && (await break_(p, s, mine, other, true)))
        return;
    }
  if (s.etapa !== "cerco") {
    // The last chance of whoever waits outside.
    const own = s.camps.find((c) => c.mio && c.afuera);
    if (own && sum(own.troops.slice(0, 3)) > them)
      await p.order("cerco", { que: "salir", town: s.town });
    return;
  }
  const inside = t?.troops.slice(0, 3) ?? [0, 0, 0];
  if (sum(inside) > 1.15 * them && !s.peleando && !s.salen)
    if (
      await p.order("cerco", {
        hero: false,
        play: false,
        que: "salir",
        town: s.town,
        troops: inside,
      })
    )
      return;
  for (const friend of p.now.pactos?.vigentes ?? []) {
    if (memo.asked[friend.user]) continue;
    memo.asked[friend.user] = true;
    await p.order("cerco", { que: "pedir", town: s.town, user: friend.user });
    break;
  }
  // With more than half of its loyalty gone, half of them would rather pay.
  memo.yields ??= p.rnd() < 0.5;
  if (s.cerrado && s.lealtad < 50 && memo.yields)
    for (const c of foes) {
      if (c.oferta && !c.oferta.mia)
        await p.order("cerco", {
          camp: c.id,
          oferta: c.oferta.id,
          que: "aceptar",
        });
      else if (!c.oferta && !(c.puede > clock.now))
        await p.order("cerco", {
          camp: c.id,
          dias: 7,
          parte: 0.3,
          que: "ofrecer",
        });
    }
}

async function help(p, s) {
  const went = (p.memo.helped ??= {});
  if (went[s.town] > clock.now - DAY || p.fighting()) return;
  for (const t of p.towns) {
    const mine = p.spare(t, 0.3);
    if (far(t, [0, s.x, s.y]) > 40 || sum(mine) < 1.15 * s.tropa) continue;
    went[s.town] = clock.now;
    await break_(p, s, mine, t, false);
    return;
  }
}
