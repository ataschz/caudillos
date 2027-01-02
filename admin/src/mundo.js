// The country: where it grows, who holds it, who wins and what is built.
import {
  bars,
  brief,
  calendar,
  civs,
  columns,
  count,
  fine,
  fmt,
  legend,
  safe,
  share,
  shift,
  stretch,
  table,
  twin,
  versus,
  weekly,
  when,
} from "./graficos.js";
import { GOODS, ORDERS, WORKS } from "./nombres.js";
import { BEYOND, PROVINCES, SIZE } from "./pais.js";

// The liveries of the game. The last one is lighter here, to be seen.
export const LIVERY = ["#7fa9cf", "#5d8a62", "#b8332a", "#d39a3a", "#7a6f68"];
const BLOCK = 4;

/** Neighbouring towns in one mark, as they are too many and too close. */
export function density(cells) {
  const blocks = new Map();
  for (const [x, y, faction] of cells) {
    const key = `${Math.floor(x / BLOCK)}:${Math.floor(y / BLOCK)}`,
      b = blocks.get(key) ?? { n: 0, x: 0, y: 0, by: [0, 0, 0, 0, 0] };
    b.n++;
    b.x += x;
    b.y += y;
    b.by[faction]++;
    blocks.set(key, b);
  }
  return [...blocks.values()]
    .map((b) => ({ ...b, x: b.x / b.n, y: b.y / b.n }))
    .sort((a, b) => b.n - a.n);
}

/** What happened in the last seven days and in the seven before. */
export function weeks(annals, today, what) {
  const [now, before] = [shift(today, -6), shift(today, -13)];
  let [n, prior] = [0, 0];
  for (const a of annals)
    if (a.what === what) {
      if (a.day >= now) n += a.n;
      else if (a.day >= before) prior += a.n;
    }
  return [n, prior];
}

function map(w) {
  const blocks = density(w.cells),
    most = Math.max(4, blocks[0]?.n ?? 0),
    r = (n) => 1 + 3.4 * Math.sqrt(n / most),
    held = w.cities.filter(([, f]) => f >= 0).length;
  return `<figure class="country"><svg viewBox="0 0 ${SIZE[0]} ${SIZE[1]}" role="img" aria-label="Dónde están los pueblos">
      <path class="far" d="${BEYOND}"/><path class="land" d="${PROVINCES}"/>
      ${blocks.map((b) => `<circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="${r(b.n).toFixed(1)}" data-tip="${count(b.n, "pueblo", "pueblos")}${b.by.map((n, f) => (n ? `\n${n} de ${civs[f][0]}` : "")).join("")}"/>`).join("")}
      ${w.cities.map(([name, f, x, y]) => `<path class="city${f < 0 ? "" : " held"}" d="M${x} ${y - 2.6}l2.6 2.6l-2.6 2.6l-2.6-2.6Z" data-tip="${safe(name)}\n${f < 0 ? "sin tomar" : `de ${civs[f][0]}`}"/>`).join("")}
    </svg><figcaption><span class="key"><i class="s0 round"></i>Pueblos, más grande donde hay más</span><span class="key"><i class="rhomb"></i>Ciudad tomada: ${fmt(held)} de ${fmt(w.cities.length)}</span></figcaption></figure>`;
}

function parties(w) {
  const all = w.factions.reduce((n, f) => n + f.players, 0),
    list = [...w.factions].sort((a, b) => b.players - a.players);
  return `<h3>Las facciones</h3>${bars(
    list.map((f) => [
      civs[f.faction][0],
      f.players,
      share(f.players, all),
      LIVERY[f.faction],
    ]),
  )}<p class="note">Jugadores que hoy tienen al menos un pueblo o una ciudad.</p>${table(
    ["", "Pueblos", "Ciudades", "Obra por pueblo", "Tropas", "Gana"],
    list.map((f) => [
      civs[f.faction][0],
      fmt(f.towns),
      fmt(f.cities),
      f.towns ? fine(f.size / f.towns) : "–",
      brief(f.troops),
      f.battles
        ? `${share(f.wins, f.battles)} <small>de ${fmt(f.battles)}</small>`
        : "–",
    ]),
    "tight",
  )}<p class="note">Obra por pueblo: niveles de todos sus edificios, sumados. Gana: qué parte de sus batallas, contra quien sea.</p>`;
}

const FIGHTS = [
  ["malon", "Malones contra pueblos", "el pueblo resiste", 1],
  ["pueblo", "Ataques entre pueblos", "gana quien ataca", 0],
  ["ciudad", "Ataques a ciudades", "gana quien ataca", 0],
  ["campo", "A campo abierto", "gana quien ataca", 0],
];
function battles(m) {
  const { annals, since } = m.world,
    started = annals.find((a) => a.what.startsWith("batalla:"))?.day,
    first = started && m.people.since < started ? m.people.since : started,
    from = stretch(m, first),
    byDay = new Map();
  for (const a of annals)
    if (a.what.startsWith("batalla:")) {
      const d = byDay.get(a.day) ?? { day: a.day, led: 0, alone: 0 };
      d[a.what === "batalla:dirigida" ? "led" : "alone"] += a.n;
      byDay.set(a.day, d);
    }
  const days = calendar(from, m.today, [...byDay.values()], {
      led: 0,
      alone: 0,
    }),
    [led, ledBefore] = weeks(annals, m.today, "batalla:dirigida"),
    [alone, aloneBefore] = weeks(annals, m.today, "batalla:sola"),
    sum = led + alone,
    fights = FIGHTS.map(([kind, name, says, side]) => {
      const won = ["ataque", "defensa"].map(
        (s) => weeks(annals, m.today, `pelea:${kind}:${s}`)[0],
      );
      return { name, says, n: won[side], all: won[0] + won[1] };
    }),
    known = fights.some((f) => f.all);
  return `<h3>Batallas</h3>
    ${
      started
        ? `<p><b class="mid">${fmt(sum)}</b> en 7 días${sum ? `, ${share(led, sum)} con alguien al mando` : ""}. <small>${weekly(sum, ledBefore + aloneBefore, m, first)}</small></p>
      ${legend(["Con alguien al mando", "Se resolvió sola"])}
      ${columns(days, {
        series: ["led", "alone"],
        first,
        tip: (d) =>
          `${count(d.led + d.alone, "batalla", "batallas")}\n${fmt(d.led)} con alguien al mando\n${fmt(d.alone)} solas`,
      })}
      ${twin(
        "batallas",
        ["Día", "Con alguien al mando", "Solas"],
        days
          .filter((d) => d.led + d.alone)
          .reverse()
          .map((d) => [when(d.day), fmt(d.led), fmt(d.alone)]),
      )}`
        : `<p class="wait">Todavía no hubo ninguna.</p>`
    }
    <h3>Quién gana, 7 días</h3>
    ${
      known
        ? `<div class="halves">${fights
            .filter((f) => f.all)
            .map(
              (f) =>
                `<div><span>${f.name}</span><b>${share(f.n, f.all)} <small>${f.says}, ${fmt(f.n)} de ${fmt(f.all)}</small></b><i><em style="width:${(100 * f.n) / f.all}%"></em></i></div>`,
            )
            .join("")}</div>`
        : ""
    }${known && since && since <= shift(m.today, -6) ? "" : `<p class="note">Quién ganó se cuenta desde el ${when(since ?? m.today)}.</p>`}`;
}

function goods(m) {
  const { annals, since } = m.world,
    kinds = GOODS.map((_, r) => r);
  for (const { what } of annals)
    if (/^(entra|gasta):\d+$/.test(what)) {
      const r = Number(what.split(":")[1]);
      if (!kinds.includes(r)) kinds.push(r);
    }
  const rows = kinds
    .map((r) => ({
      name: GOODS[r] ?? `Bien ${r}`,
      came: weeks(annals, m.today, `entra:${r}`)[0],
      went: weeks(annals, m.today, `gasta:${r}`)[0],
    }))
    .filter((r) => r.came || r.went);
  if (!rows.length)
    return `<h3>Lo que se produce y se gasta</h3><p class="wait">Se cuenta desde el ${when(since ?? m.today)}. Todavía no hay nada.</p>`;
  const most = Math.max(...rows.flatMap((r) => [r.came, r.went]));
  const part = (n, i) =>
    `<i><em class="s${i}" style="width:${(100 * Math.max(0, n)) / most}%"></em></i><b>${brief(n)}</b>`;
  return `<h3>Lo que se produce y se gasta, 7 días</h3>${legend(["Producido", "Gastado"])}
    <div class="twofold">${rows
      .map(
        (r) =>
          `<span>${r.name}</span><div>${part(r.came, 0)}${part(r.went, 1)}</div><small>se gasta el ${share(r.went, r.came)}</small>`,
      )
      .join("")}</div>
    <p class="note">Producido: lo que entró a los galpones de los jugadores, descontada la comida de la tropa. Gastado: obras, tropas y demás pagos.${since > shift(m.today, -6) ? ` Se cuenta desde el ${when(since)}.` : ""}</p>`;
}

function works(w) {
  const towns = w.factions.reduce((n, f) => n + f.towns, 0),
    list = [...w.built].sort((a, b) => b.towns - a.towns || b.sum - a.sum);
  if (!towns)
    return `<h3>Qué construyen</h3><p class="wait">Todavía no hay pueblos.</p>`;
  return `<h3>Qué construyen</h3>${bars(
    list.map((b) => [
      WORKS[b.work] ?? `Obra ${b.work}`,
      b.towns,
      `nivel ${fine(b.sum / b.works)}`,
    ]),
    {
      most: Math.max(towns, ...list.map((b) => b.towns)),
      written: (n) => share(n, towns),
    },
  )}<p class="note">En qué parte de los ${fmt(towns)} pueblos está cada edificio, y su nivel promedio donde está.</p>`;
}

function growth(m) {
  if (!m.ages.length) return "";
  const until = ({ from }) => {
    const next = [2, 4, 8, 15, 31].find((n) => n > from);
    return next ? `${from} a ${next - 1} días` : `${from} días o más`;
  };
  return `<h3>Cuánto crecen</h3>${bars(
    m.ages.map((a) => [
      until(a),
      a.size / a.towns,
      count(a.towns, "pueblo", "pueblos"),
    ]),
    { written: fine },
  )}<p class="note">Niveles de obra por pueblo, según los días que tiene la cuenta.</p>`;
}

const EVENTS = {
  "evento:malon": "Malones y bandoleros",
  "evento:trato": "Contrabandistas",
  "evento:sequia": "Sequías",
  "evento:hambruna": "Hambrunas en ciudades",
  "evento:epidemia": "Epidemias en ciudades",
  "evento:motin": "Motines en ciudades",
  "evento:feria": "Ferias",
  "evento:socorrida": "Crisis cortadas con ayuda",
  conquista: "Ciudades conquistadas",
  partida: "Pueblos que perdieron gente por no pagarle",
  "partida:bandoleros": "Bandoleros que siguieron a un caudillo",
  "partida:despedida": "Partidas despedidas",
  expedicion: "Expediciones para fundar",
  "expedicion:arraigo": "Pueblos que echaron raíces",
  "expedicion:hambre": "Pueblos nuevos sin alimento",
  oferta: "Ofertas en el mercado",
  "trato:cerrado": "Tratos cerrados",
  "trato:animales": "Tratos de animales, cerca",
  "trato:animales:lejos": "Tratos de animales a más de 30 casilleros",
  "animales:enviados": "Animales mandados entre pueblos propios",
  "animales:comprados": "Animales comprados en ciudades",
  "animales:vendidos": "Animales vendidos en ciudades",
  pedido: "Pedidos de ayuda",
  "tropa:prestada": "Tropa prestada a un amigo",
  "tropa:sinpedir": "Tropa mandada a defender sin pedido",
  "tropa:hambre": "Tropa mandada sin pedido que pasó hambre",
  "pueblo:auxiliares": "Auxiliares pedidos a una nación",
  "auxiliares:vuelta:bajas": "Auxiliares que se volvieron por bajas",
  "auxiliares:vuelta:comida": "Auxiliares que se volvieron por hambre",
  "auxiliares:vuelta:pueblo": "Auxiliares que perdieron su pueblo",
  "auxiliares:vuelta:roto": "Auxiliares idos al romperse el tratado",
  "auxiliares:vuelta:tratado": "Auxiliares idos al vencer el tratado",
  "auxiliares:vuelta:volver": "Auxiliares despedidos",
  apoyo: "Ayudas mandadas",
  "trato:ciudad": "Cambios en ciudades",
  "casa:abierta": "Casas de comercio abiertas",
  "casa:acopio": "Carretas que salieron solas a una casa",
  "casa:cerrada": "Casas que cerró su dueño",
  "casa:clausurada": "Casas que cerró quien gobierna",
  "casa:perdida": "Casas perdidas por atacar la ciudad",
};
function doings(m) {
  const orders = m.tallies.filter(
      (t) => t.what.startsWith("orden:") && (t.n || t.prior),
    ),
    first = m.people.since,
    whole = first && first <= shift(m.today, -13),
    happened = Object.entries(EVENTS)
      .map(([what, name]) => [name, ...weeks(m.world.annals, m.today, what)])
      .filter(([, n, prior]) => n || prior),
    lines = (rows) =>
      table(
        ["", "7 días", ...(whole ? ["Antes"] : [])],
        rows.map(([name, n, prior]) => [
          name,
          fmt(n),
          ...(whole ? [fmt(prior)] : []),
        ]),
        "tight",
      );
  return [
    `<h3>Qué hacen</h3>${
      orders.length
        ? lines(
            orders
              .slice(0, 12)
              .map((t) => [
                ORDERS[t.what.slice(6)] ?? safe(t.what.slice(6)),
                t.n,
                t.prior,
              ]),
          )
        : `<p class="wait">Todavía nadie dio órdenes.</p>`
    }${whole || !first ? "" : `<p class="note">${versus(0, 0, { first, from: shift(m.today, -13), today: m.today, before: "" }).replace(/^s/, "S")}.</p>`}`,
    happened.length ? `<h3>Qué pasa</h3>${lines(happened)}` : "",
  ];
}

const ROOMS = { m: "world", f: "faction", g: "group", d: "letter" };
export function talk(m) {
  const byDay = new Map();
  for (const c of m.chat) {
    const d = byDay.get(c.day) ?? {
      day: c.day,
      world: 0,
      faction: 0,
      group: 0,
      letter: 0,
    };
    d[ROOMS[c.kind]] = c.n;
    byDay.set(c.day, d);
  }
  if (!byDay.size)
    return `<h3>La charla</h3><p class="wait">Todavía no hay mensajes.</p>`;
  const first = [...byDay.keys()].sort()[0],
    days = calendar(stretch(m, first), m.today, [...byDay.values()], {
      world: 0,
      faction: 0,
      group: 0,
      letter: 0,
    }),
    all = (d) => d.world + d.faction + d.group + d.letter,
    sum = (list) => list.reduce((n, d) => n + all(d), 0);
  return `<h3>La charla</h3><p><b class="mid">${fmt(sum(days.slice(-7)))}</b> mensajes en 7 días. <small>${weekly(sum(days.slice(-7)), sum(days.slice(-14, -7)), m, first)}</small></p>
    ${legend(["Mundo", "Facción", "Cartas", "Grupos"])}
    ${columns(days, {
      series: ["world", "faction", "letter", "group"],
      first,
      tip: (d) =>
        `${count(all(d), "mensaje", "mensajes")}\n${fmt(d.world)} en el mundo\n${fmt(d.faction)} en facciones\n${count(d.letter, "carta", "cartas")}\n${fmt(d.group)} en grupos`,
    })}
    ${twin(
      "charla",
      ["Día", "Mundo", "Facción", "Cartas", "Grupos"],
      days
        .filter(all)
        .reverse()
        .map((d) => [
          when(d.day),
          fmt(d.world),
          fmt(d.faction),
          fmt(d.letter),
          fmt(d.group),
        ]),
    )}<p class="note">Los que siguen guardados. Se cuentan, no se leen.</p>`;
}

export function worldPage(m) {
  const w = m.world,
    { live } = w,
    towns = w.factions.reduce((n, f) => n + f.towns, 0),
    founded = m.tallies.find((t) => t.what === "orden:fundacion") ?? {
      n: 0,
      prior: 0,
    };
  const [orders, happens] = doings(m);
  return `<h2>El país</h2>
    <p class="lead">${count(towns, "pueblo", "pueblos")} de ${count(w.rulers, "caudillo", "caudillos")}. En los últimos 7 días ${count(founded.n, "caudillo fundó", "caudillos fundaron")} su primer pueblo. <small>${weekly(founded.n, founded.prior, m, m.people.since)}</small></p>
    <p>En este momento: ${count(live.marches, "marcha", "marchas")} en camino, ${count(live.battles, "batalla", "batallas")}, ${count(live.droughts, "sequía", "sequías")}${live.offers ? ` y ${count(live.offers, "oferta", "ofertas")} en el mercado` : ""}.</p>
    <div class="pair"><section>${map(w)}</section><section>${parties(w)}${growth(m)}</section></div>
    <div class="pair"><section>${battles(m)}</section><section>${goods(m)}${works(w)}</section></div>
    <div class="pair"><section>${orders}</section><section>${happens}</section></div>
    ${talk(m)}`;
}
