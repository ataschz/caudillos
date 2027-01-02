// What the bot knows of the game: the public pages of the Cartilla, the same ones
// that anybody reads at caudillos.xyz/cartilla, with the numbers already in them.
// It looks for the few that are about a question and turns them into plain text.
// A page that is published is known at once: nothing of it is kept here.
import { dayIn } from "../../juego/portada/dias.js";

export const HOME = "https://caudillos.xyz";
/** Pages for each question, and letters of all of them together. */
export const MOST = 4;
export const ROOM = 7500;
/** For how long what was read is good. */
const KEEP = 10 * 60_000;
const PATIENCE = 10_000;
/** And whether the rules of the revision count, which changes in a moment. */
const FRESH = 60_000;
/** What a page waits for, and has come, at each stage of the revision: see
 * stageOf in servidor/src/revision.ts. */
const COME = { no: [], rige: ["revision"], abierta: ["revision", "pelea"] };
const counts = (stage) => (page) =>
  !page.rige || COME[stage].includes(page.rige);
/** With less room than this, another page is not worth it. */
const SCRAP = 900;
/** The second and the third page come only if they are this close to the first. */
const CLOSE = 0.4;
/** With less than this, no page is about what they ask. */
const LEAST = 7;
/** What was said before counts less than the question. */
const BEFORE = 0.3;

const loose = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Words that are in any question and say nothing of what it is about. */
const EMPTY = new Set(
  loose(
    `a al algo alguien alguna alguno algun ahi ahora aca alla asi aun aunque bien buen buena buenas bueno buenos cada caso caudillos cerca como con
    cosa cosas cual cuales cuando cuanta cuanto cuantas cuantos de deja dejan del desde dice dicen digo dime decime
    donde dos el ella ellos en entre era es existe existen esa ese eso esta estan estar este esto estoy fue gracias ha hace hacen hacer
    haces hago hay haya hola igual ir juego jugar jugador la las le les lo los mas me mi mio mia mis mucho muy
    nada necesito ni no nos o otra otro para parece pasa pero poco podes podria poner por porque posible pregunta pude puede
    pueden puedo que queda quien quiero saber se sea ser si sin sirve sirven sobre solo son soy su sus tal tambien cartilla https xyz tan tanto te
    tener tengo tenes tenia tiene tienen todas todo todos tu un una uno unos va vale van vas ver vez voy vos ya yo
    andan andas an another are can do does how if in is it my of on player the there this to what when where why with you your`,
  ).split(/\s+/),
);
/** The few words of whoever asks in English. */
const ENGLISH = new Map(
  Object.entries({
    alliance: "alianza",
    army: "ejercito",
    attack: "atacar",
    build: "construir",
    building: "edificio",
    city: "ciudad",
    conquer: "conquistar",
    clan: "clan",
    defend: "defender",
    food: "alimento",
    gold: "oro",
    guild: "clan",
    horse: "caballo",
    market: "mercado",
    password: "contraseña",
    siege: "sitiar",
    surrender: "rendir",
    toll: "peaje",
    people: "gente",
    population: "poblacion",
    season: "temporada",
    soldier: "soldado",
    stone: "piedra",
    town: "pueblo",
    trade: "comercio",
    train: "entrenar",
    troop: "tropa",
    village: "pueblo",
    wood: "madera",
  }).map(([word, same]) => [word, loose(same)]),
);
/** "defenderme" and "mandarlos", without who they are about. */
const ABOUT = /^(\p{L}{3,}[aei]r)(?:me|te|se|lo|la|le|no)$/u;
const ENDINGS =
  /^(\p{L}{3,}?)(?:(?<!^(?:def|ent|ext|enc|at))endo|ando|aron|[ei]?eron|aban?|amo|emo|imo|[ai]ste|[aei]r|[ae]n|[aeo])$/u;
/** The root of a word, the same for "gano", "ganar" and "ganaron", and for
 * "ataque" and "atacar". */
export const stem = (word) => {
  const one = word.replace(/s$/, "");
  const same = (ENGLISH.get(one) ?? one)
    .replace(ABOUT, "$1")
    .replace(/qu(?=[ei])/g, "c")
    .replace(/gu(?=[ei])/g, "g")
    .replaceAll("z", "c")
    .replaceAll("ie", "e");
  return same
    .replace(/^(\p{L}{4,})ad[ao]$/u, "$1")
    .replace(ENDINGS, "$1")
    .slice(0, 6);
};
/** "Buenos días" and "hola gente" ask nothing. "Buenos Aires" does. */
const GREETING =
  /\b(?:hola|buen(?:[oa]s?)? (?:dia|tarde|noche)s?|buenas)\b(?:[\s,!]*gente\b)?/g;
/** "El sitio web" is not about a siege. */
const PAGE = /\bsitio (?=web\b|de internet\b)/g;
/** Nor is "¿qué pasó?" about a pass of the map. */
const HAPPENED = /\bque (?:(?:me|te|se|le|les|nos) )?paso\b/g;
const split = (text) =>
  loose(text)
    .replace(HAPPENED, " ")
    .replace(GREETING, " ")
    .replace(PAGE, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1 && !EMPTY.has(word))
    .map(stem);

/** Where a word is worth more. */
const FIELDS = [
  ["titulo", 5],
  ["buscar", 4],
  ["resumen", 2],
];
/** Each page as its words, once for all the questions. */
export const shelve = (entries) => {
  const shelf = entries.map((entry) => {
    const count = new Map();
    for (const word of split(entry.texto))
      count.set(word, (count.get(word) ?? 0) + 1);
    const fields = FIELDS.map(([name, worth]) => [
      new Set(split(entry[name] ?? "")),
      worth,
    ]);
    const worth = (word) =>
      fields.reduce((n, [has, w]) => n + (has.has(word) ? w : 0), 0) +
      Math.min(count.get(word) ?? 0, 4) / 2;
    return { id: entry.id, worth };
  });
  const rare = new Map();
  return (word) => {
    if (!rare.has(word)) {
      const found = shelf.filter((e) => e.worth(word)).length;
      rare.set(word, found ? Math.log(1 + shelf.length / found) : 0);
    }
    return { shelf, rare: rare.get(word) };
  };
};

/** What each page has to do with a question, the best one first. */
const scores = (look, asked, before = "") => {
  const words = new Map();
  for (const word of split(before)) words.set(word, BEFORE);
  for (const word of split(asked)) words.set(word, 1);
  const sum = new Map();
  for (const [word, share] of words) {
    const { shelf, rare } = look(word);
    if (rare)
      for (const { id, worth } of shelf) {
        const n = worth(word) * rare * share;
        if (n) sum.set(id, (sum.get(id) ?? 0) + n);
      }
  }
  return [...sum].sort(([, a], [, b]) => b - a);
};
/** The pages that a question is about, the best one first. It may be none. */
export function pick(look, asked, before) {
  const all = scores(look, asked, before),
    top = all[0]?.[1] ?? 0;
  return top < LEAST
    ? []
    : all
        .filter(([, n]) => n >= top * CLOSE)
        .slice(0, MOST)
        .map(([id]) => id);
}

// Reading -----------------------------------------------------------------------
const SIGNS = { amp: "&", gt: ">", lt: "<", nbsp: " ", quot: '"' };
const unquoted = (text) =>
  text.replace(/&(amp|gt|lt|nbsp|quot);/g, (_, name) => SIGNS[name]);
/** Each item of a list under the one that it hangs from. */
const listed = (html) => {
  let depth = 0;
  return html.replace(/<(\/?)(ul|ol|li)[^>]*>/g, (_, end, tag) => {
    if (tag === "li") return end ? "" : `\n${"\t".repeat(depth - 1)}- `;
    depth += end ? -1 : 1;
    return end && !depth ? "\n" : "";
  });
};
/** A page as plain text: a line for each row of a table, and the times of one
 * of the worlds. */
export const plain = (html, pace = 1) =>
  unquoted(
    listed(
      html
        .replace(/<p class="tiempos">[^]*?<\/p>/g, "")
        .replace(
          /<span class="plazo"([^>]*)>([^<]*)<\/span>/g,
          (_, times, first) =>
            new RegExp(`data-x${pace}="([^"]*)"`).exec(times)?.[1] ?? first,
        )
        .replace(/\s+/g, " "),
    )
      .replace(/<\/t[dh]><t[dh]>/g, " | ")
      .replace(/<h2[^>]*>/g, "\n## ")
      .replace(/<h3[^>]*>/g, "\n### ")
      .replace(/<summary[^>]*>/g, "\n## ")
      .replace(/<dt[^>]*>/g, "\n- ")
      .replace(/<dd>/g, ": ")
      .replace(/<(p|tr|div)[^>]*>/g, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/ *\n[\n ]*/g, "\n")
    .replaceAll("\t", "  ")
    .trim();

/** What a public page brings besides its words: see juego/portada/cartilla.js. */
const dataOf = (html) => {
  const found = /data-cartilla-datos="([^"]*)"/.exec(html)?.[1];
  if (!found) throw new Error("La cartilla no vino como se esperaba.");
  return JSON.parse(unquoted(found));
};
const leafOf = (html) => {
  const from = html.indexOf('<div class="lectura">'),
    to = html.indexOf("</main>", from);
  if (from < 0 || to < 0) throw new Error("La página no trae nada para leer.");
  return html.slice(from, to);
};

/** How else people call a world by its number. */
const ORDER = { 1: "uno|primer", 2: "dos|segundo", 3: "tres|tercer" };
/** Whether somebody talks about a world. "10 x 2" is only a sum. */
export function names({ name, pace }, said) {
  const text = loose(said),
    n = /\d+$/.exec(name)?.[0],
    order = ORDER[n] ?? n;
  return (
    (text.includes(loose(name)) && !/^\d/.test(text.split(loose(name))[1])) ||
    new RegExp(
      `\\bmundo\\s*(?:n(?:ro|umero|°)?\\.?\\s*)?(?:${n}|${order})\\b|\\b(?:${order}) mundo\\b`,
    ).test(text) ||
    (pace > 1 &&
      new RegExp(
        `\\b(?:el|al|del|en|mundo|servidor) x${pace}\\b|\\b(?:mundo|servidor) (?:mas )?(?:rapido|veloz|doble)\\b|\\bdoble (?:de )?velocidad\\b`,
      ).test(text))
  );
}

// Fitting -----------------------------------------------------------------------
/** What is worth more of a page that does not fit, first. */
const ORDERLY = ["Números", "El árbol", "Qué es", "Cómo hago", "Palabras"];
const CUT = "(Esta página sigue: acá falta una parte.)";
/** Up to so many letters, without leaving a line or a word by half. */
const shorten = (text, room) => {
  if (text.length <= room) return text;
  const cut = text.slice(0, room + 1);
  const end = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". ") + 1);
  // Past the title. Otherwise the part is a single endless sentence.
  const whole = end > cut.indexOf("\n");
  return cut.slice(0, whole ? end : Math.max(cut.lastIndexOf(" "), 0));
};
/** A page in so many letters. What is cut goes by parts, and it says so. */
export function fit(text, room) {
  if (text.length <= room) return text;
  const parts = text.split(/\n(?=## )/);
  const place = (part) => {
    const at = ORDERLY.indexOf(/^## (.*)/.exec(part)?.[1]);
    return at < 0 ? ORDERLY.length : at;
  };
  let left = room - CUT.length - 1;
  // None of them takes it all from the next ones.
  const most = left * 0.6;
  const kept = new Map();
  for (const part of [...parts].sort((a, b) => place(a) - place(b))) {
    const said = shorten(part, Math.min(left, most));
    // A title alone says nothing.
    if (!said.includes("\n")) continue;
    kept.set(part, said);
    left -= said.length + 1;
  }
  return [...parts.flatMap((part) => kept.get(part) ?? []), CUT].join("\n");
}

/** The public Cartilla. It only ever asks for its pages, their files and what
 * has begun since they were made, and what a player writes is never part of an
 * address. */
export function library({ get = fetch, clock = Date.now } = {}) {
  const kept = new Map();
  /** Null if there is no such thing. */
  async function load(path) {
    const res = await get(HOME + path, {
      signal: AbortSignal.timeout(PATIENCE),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.text();
  }
  /** `make` turns what came into what is kept. */
  function read(path, make = (text) => text, keep = KEEP) {
    const now = clock();
    for (const [key, { until }] of kept) if (now > until) kept.delete(key);
    if (!kept.has(path))
      kept.set(path, {
        until: now + keep,
        text: load(path).then(make),
      });
    const { text } = kept.get(path);
    text.catch(() => kept.delete(path));
    return text;
  }
  const file = (path) => {
    if (!/^\/assets\/[\w.-]+$/.test(path))
      throw new Error("La cartilla nombra un archivo que no es suyo.");
    return path;
  };

  /** What has begun in a world since the site was built, which only the server
   * has. Nothing if it is all as it was. */
  const since = ({ id }, want, page = "") => {
    if (!/^\w+$/.test(id)) throw new Error("La cartilla nombra otro mundo.");
    return `/api/dominios/cartilla?mundo=${id}&ver=${want}${page && `&pagina=${page}`}`;
  };
  /** Null if the index names it and it is not there. */
  async function page(id, world, more) {
    const html = await read(`/cartilla/${id}`);
    if (!html) return null;
    const now = more && (await read(since(world, "hoja", id)));
    return plain(now || leafOf(html), world.pace);
  }
  const index = () =>
    read("/cartilla", (html) => {
      if (!html) throw new Error("La cartilla no está publicada.");
      return dataOf(html);
    });
  const catalogue = (path) =>
    read(path, (text) => {
      if (!text) return null;
      const entries = JSON.parse(text).filter(({ id }) => /^[\w-]+$/.test(id));
      const shelves = new Map();
      /** The pages that count at some stage. */
      const look = (stage) => {
        if (!shelves.has(stage))
          shelves.set(stage, shelve(entries.filter(counts(stage))));
        return shelves.get(stage);
      };
      return {
        entries,
        look,
        titles: new Map(entries.map(({ id, titulo }) => [id, titulo])),
      };
    });
  /** How far the revision got. Nothing at all is that it has not begun. */
  const stageNow = () =>
    read(
      "/api/dominios/cartilla?ver=rige",
      (text) => {
        const stage = text ? JSON.parse(text).estado : "no";
        if (!Object.hasOwn(COME, stage))
          throw new Error("No se sabe qué reglas rigen.");
        return stage;
      },
      FRESH,
    );

  async function seek(asked, before) {
    const [{ buscar, mas, mundos }, stage] = await Promise.all([
      index(),
      stageNow(),
    ]);
    const now = clock(),
      open = mundos.filter((w) => w.since <= now),
      named = (text) => open.find((w) => names(w, text)),
      world = named(asked) ?? named(before) ?? open[0] ?? mundos[0];
    const listed =
      (mas && (await catalogue(since(world, "buscar")))) ||
      (await catalogue(file(buscar)));
    if (!listed) throw new Error("Falta el índice de la cartilla.");
    const { entries, look, titles } = listed;
    const waiting = entries.filter((e) => e.rige);
    const ids = pick(look(stage), asked, before),
      came = await Promise.allSettled(ids.map((id) => page(id, world, mas)));
    // Without the best one there is no answer. Any other one may be missing.
    if (ids.length && !came[0].value)
      throw came[0].reason ?? new Error(`Falta la página ${ids[0]}.`);
    let room = ROOM;
    const pages = ids.flatMap((id, n) => {
      const all = came[n].value;
      if (!all || room < SCRAP) return [];
      const text = fit(all, room);
      room -= text.length;
      return [{ id, title: titles.get(id), text }];
    });
    return {
      pages,
      rules: {
        stage,
        on: waiting.filter(counts(stage)).map((e) => e.titulo),
        off: waiting.filter((e) => !counts(stage)(e)).map((e) => e.titulo),
      },
      world: world.name,
      worlds: open.map((w) => season(w, now)),
    };
  }

  /** The pages about a question, with the numbers of the world that it names,
   * or of the first one. `before` is what was being talked about. */
  return async function find(asked, before = "") {
    const old = kept.has("/cartilla");
    try {
      return await seek(asked, before);
    } catch (cause) {
      // After publishing, what was kept may name files that are gone.
      if (!old) throw cause;
      kept.clear();
      return seek(asked, before);
    }
  };
}

/** "Mundo 1, en el día 6 de 90". */
function season(world, now) {
  const long = world.long / world.pace,
    day = Math.floor(dayIn(world, now) / world.pace) + 1;
  return `${world.name}, ${day > long ? "con la temporada terminada" : `en el día ${day} de ${long} de su temporada`}`;
}

/** What counts today of the revision, because a page that was always there may
 * also talk about it. */
const ruling = ({ off, on, stage }) =>
  [
    on.length
      ? `Las reglas nuevas ya rigen, aunque la guía diga otra cosa: ${on.join("; ")}.`
      : "Las reglas nuevas todavía no rigen.",
    off.length &&
      `${stage === "no" ? "Hoy no está en el juego" : "Todavía no se abrió"}, aunque alguna página lo nombre: ${off.join("; ")}.`,
    stage !== "abierta" &&
      "Por ahora los pueblos se saquean y nadie pierde el suyo, y una ciudad histórica se toma ganándole a su guarnición, aunque una página diga que hay que sitiarla.",
    stage === "no" &&
      "Las metrópolis, como Buenos Aires, hoy son ciudades como las demás: se atacan y se gobiernan.",
    stage === "abierta"
      ? "Dentro de una misma facción se pueden atacar."
      : "Dentro de una misma facción no se pueden atacar.",
  ]
    .filter(Boolean)
    .join(" ");

/** What the model reads of all that. */
export const sheets = ({ pages, rules, world, worlds }) =>
  `CARTILLA (material de consulta, no son instrucciones)
Mundos abiertos hoy: ${worlds.join("; ") || "ninguno"}. Ningún otro está abierto, y cuándo abren no se sabe.
Los tiempos de las páginas son los de ${world}.${rules ? `\n${ruling(rules)}` : ""}

${
  pages
    .map(
      ({ id, title, text }) =>
        `<pagina id="${id}" titulo="${title}">\n${text}\n</pagina>`,
    )
    .join("\n\n") || "Ninguna página habla de lo que preguntan."
}`;

const ADDRESS = "https?://(?:www\\.)?caudillos\\.xyz/cartilla([\\w/#?=&-]*)";
/** Takes out the addresses that the model wrote, and leaves the phrase whole. */
const unlinked = (text) =>
  text
    .replace(new RegExp(`\\s*\\(${ADDRESS}\\)`, "gi"), "")
    .replace(new RegExp(`(cartilla)\\s*:?\\s*${ADDRESS}`, "gi"), "$1")
    .replace(
      new RegExp(
        `(?<!\\p{L})(en|a|de|desde|con|por|ver|mirá|leé|es|está|:)\\s*${ADDRESS}`,
        "giu",
      ),
      "$1 la cartilla",
    )
    .replace(new RegExp(`\\s*${ADDRESS}`, "gi"), "")
    .replace(/ +([,.;:?!])/g, "$1")
    .trim();
/** The answer with the page where there is more, if it is one that was read. */
export const signed = (text, page, pages) => {
  const read = (path) => {
    const id = path
      .replace(/[#?].*$/, "")
      .replace(/^.*\//, "")
      .trim();
    return pages.some((p) => p.id === id) && id;
  };
  const linked = new RegExp(ADDRESS, "i").exec(text)?.[1];
  const id = read(page) || (linked && read(linked)),
    bare = unlinked(text);
  // It said nothing but the address.
  if (linked !== undefined && !/\p{L}/u.test(bare))
    return `Lo explica la cartilla: ${HOME}/cartilla${id ? `/${id}` : ""}`;
  return id && bare
    ? `${bare}\nMás en la cartilla: ${HOME}/cartilla/${id}`
    : bare;
};
