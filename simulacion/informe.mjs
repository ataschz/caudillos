// What one or more simulations measured, to read or to compare.
//
//   node simulacion/informe.mjs base
//   node simulacion/informe.mjs base con-sitio --papel <resultado.json>
//
// Each name gathers all its seeds. --papel puts the numbers of the model on
// paper (sitios.py) next to them. --salida writes it in a file.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RESULTS } from "./carpetas.mjs";
import { isPart } from "./partes.mjs";

const args = process.argv.slice(2);
const value = (name) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined;
const names = args.filter(
  (a, n) => !a.startsWith("--") && !args[n - 1]?.startsWith("--"),
);
if (!names.length) throw new Error("Falta el nombre de una simulación");

const sum = (list) => list.reduce((a, b) => a + b, 0);
const mean = (list) => (list.length ? sum(list) / list.length : 0);
const middle = (list) =>
  [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const show = (n) =>
  n === undefined || !Number.isFinite(n)
    ? "–"
    : n.toLocaleString("es-AR", {
        maximumFractionDigits: Math.abs(n) < 100 ? 1 : 0,
      });
const KINDS = {
  casual: "casi no juega",
  liviano: "poco",
  medio: "bastante",
  fuerte: "mucho",
};
const table = (head, rows) =>
  [
    `| ${head.join(" | ")} |`,
    `| --- |${" ---: |".repeat(head.length - 1)}`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");

const runs = names.map((name) => {
  const files = readdirSync(RESULTS).filter(
    (n) => n.replace(/-\d+\.json$/, "") === name && n.endsWith(".json"),
  );
  if (!files.length)
    throw new Error(`No hay resultados de ${name} en ${RESULTS}`);
  return {
    name,
    seeds: files.map((n) => JSON.parse(readFileSync(join(RESULTS, n), "utf8"))),
  };
});
const many = runs.length > 1;
/** One number for each simulation, the average of its seeds. Whatever counts
 * people is for the whole country, also when only some of them played. */
const each = (of) =>
  runs.map(({ seeds }) =>
    show(mean(seeds.map(of).filter((n) => n !== undefined))),
  );
const total = (of) => each((s) => s.parte * sum(s.dias.map(of)));
const last = (of) => each((s) => of(s.dias.at(-1)));
const everybody = (o) => sum(Object.values(o));
const weeksOf = (s) => {
  const weeks = [];
  for (const d of s.dias) (weeks[Math.floor((d.dia - 1) / 7)] ??= []).push(d);
  return weeks;
};

const out = [];
const section = (title, ...text) => out.push(`## ${title}`, ...text);
const columns = ["", ...runs.map((r) => r.name)];
const [{ seeds: one }] = runs;
out.push(
  `# Mundo de prueba: ${names.join(" contra ")}`,
  runs
    .map(
      ({ name, seeds }) =>
        `- **${name}**: ${seeds.length} ${seeds.length > 1 ? "corridas" : "corrida"} de ${seeds[0].dias.length} días, desde ${seeds[0].desde === "copia" ? "la copia del mundo" : "un mundo vacío"}${seeds[0].parte > 1 ? `, con uno de cada ${seeds[0].parte} caudillos (los totales de gente ya están multiplicados)` : ""}. Tardó ${show(mean(seeds.map((s) => s.segundos)) / 60)} minutos.`,
    )
    .join("\n"),
);

section(
  "Quién queda afuera",
  table(columns, [
    [
      "Activos que se quedan sin pueblo",
      ...total((d) => everybody(d.pueblos.afuera)),
    ],
    [
      "Por semana",
      ...each(
        (s) =>
          (s.parte * sum(s.dias.map((d) => everybody(d.pueblos.afuera)))) /
          (s.dias.length / 7),
      ),
    ],
    [
      "La peor semana",
      ...each(
        (s) =>
          s.parte *
          Math.max(
            ...weeksOf(s).map((w) =>
              sum(w.map((d) => everybody(d.pueblos.afuera))),
            ),
          ),
      ),
    ],
    ...Object.entries(KINDS).map(([k, label]) => [
      `De los que juegan: ${label}`,
      ...total((d) => d.pueblos.afuera[k]),
    ]),
    ["De los que ya se habían ido", ...total((d) => d.pueblos.afueraIdos)],
  ]),
);
section(
  "Pueblos que cambian de mano",
  table(columns, [
    ["Pueblos tomados", ...total((d) => d.pueblos.pueblos)],
    ["Ciudades tomadas", ...total((d) => d.pueblos.ciudades)],
    ["A gente que juega", ...total((d) => d.pueblos.deActivos)],
    ["A gente que se fue", ...total((d) => d.pueblos.deIdos)],
    [
      "Sin dueño nuevo (mudanzas y ruinas)",
      ...total((d) => d.pueblos.perdidos),
    ],
  ]),
);
section(
  "Los diez que más tomaron, el último día",
  table(columns, [
    ["Pueblos", ...last((d) => d.pueblos.mayores.pueblos)],
    ["Tomados", ...last((d) => d.pueblos.mayores.tomados)],
    ["Tropa", ...last((d) => d.pueblos.mayores.tropa)],
    [
      "Tropa libre, sin la guarnición de lo tomado",
      ...last((d) => d.pueblos.mayores.libre),
    ],
    ["El que más pueblos tiene", ...last((d) => d.pueblos.mayor.pueblos)],
    ["Su tropa", ...last((d) => d.pueblos.primero?.tropa)],
    ["Su tropa libre", ...last((d) => d.pueblos.primero?.libre)],
    ["El que más tropa tiene", ...last((d) => d.pueblos.mayor.tropa)],
  ]),
);
section(
  "Cómo crece cada clase",
  ...runs.map(({ name, seeds }) => {
    const days = seeds[0].dias
      .map((d) => d.dia)
      .filter(
        (d, _, all) =>
          d % Math.max(1, Math.round(all.length / 8)) === 0 || d === all.length,
      );
    const at = (d, what, k) =>
      show(
        mean(
          seeds
            .map((s) => s.dias[d - 1]?.pueblos[what][k])
            .filter((n) => n !== undefined),
        ),
      );
    return [
      many
        ? `**${name}**`
        : "Activos, y niveles y soldados del que está en el medio de su clase:",
      table(
        [
          "Día",
          ...Object.values(KINDS).map((k) => `${k}: activos · niveles · tropa`),
        ],
        days.map((d) => [
          show(seeds[0].dias[d - 1].pueblos.dia),
          ...Object.keys(KINDS).map((k) =>
            [
              show(
                seeds[0].parte *
                  mean(
                    seeds.map((s) => s.dias[d - 1]?.pueblos.activos[k] ?? 0),
                  ),
              ),
              at(d, "niveles", k),
              at(d, "tropa", k),
            ].join(" · "),
          ),
        ]),
      ),
    ].join("\n\n");
  }),
);

const loyal = runs.map(({ seeds }) =>
  seeds.map((s) => s.dias.at(-1).lealtad).filter(Boolean),
);
if (loyal.some((l) => l.length)) {
  const classes = [
    ...new Set(loyal.flat().flatMap((l) => Object.keys(l))),
  ].filter((c) => c !== "ahora");
  section(
    "Lealtad el último día",
    table(
      [
        "Clase de pueblo",
        ...runs.map((r) => `${r.name}: promedio · por debajo de 60 · de 30`),
      ],
      classes.map((c) => [
        c,
        ...loyal.map((l) => {
          const has = l.map((x) => x[c]).filter(Boolean);
          const share = (k) =>
            `${show((100 * sum(has.map((x) => x[k]))) / (sum(has.map((x) => x.pueblos)) || 1))} %`;
          return has.length
            ? `${show(mean(has.map((x) => x.promedio)))} · ${share("bajo60")} · ${share("bajo30")}`
            : "–";
        }),
      ]),
    ),
  );
  const share = (v, k) => `${show((100 * v[k]) / (v.pueblos || 1))} %`;
  for (const { name, seeds } of runs) {
    const weeks = seeds[0].dias.filter((d) => d.lealtad?.ahora);
    if (!weeks.length) continue;
    section(
      many ? `La lealtad con el tiempo: ${name}` : "La lealtad con el tiempo",
      "De los que siguen jugando. Cada día, como está en ese momento y no la última vez que alguien miró.",
      table(
        [
          "Día de la simulación",
          "Pueblos",
          "Promedio",
          "Bajo 60",
          "Bajo 30",
          "Rinden",
          "Primer pueblo: bajo 60 · 30",
          "Pueblos de más: bajo 60 · 30",
          "Entran menos de una vez por día",
          "De ellos, con algún pueblo bajo 30",
          "Del resto, con algún pueblo bajo 30",
        ],
        weeks.map(({ dia, lealtad: { ahora: a } }) => [
          dia,
          show(a.juegan.pueblos),
          show(a.juegan.promedio),
          share(a.juegan, "bajo60"),
          share(a.juegan, "bajo30"),
          `${show(100 * (a.juegan.rinde - 1))} %`,
          `${share(a.primeros, "bajo60")} · ${share(a.primeros, "bajo30")}`,
          `${share(a.deMas, "bajo60")} · ${share(a.deMas, "bajo30")}`,
          show(a.menosDeUnaVez.caudillos),
          show(a.menosDeUnaVez.conAlgunoBajo30),
          show(a.unaVezOMas.conAlgunoBajo30),
        ]),
      ),
    );
  }
} else section("Lealtad", "Este servidor todavía no la tiene.");

/** What another town gives, and what it takes to keep it. */
function second(name, seeds) {
  const extras = seeds.flatMap((s) => s.dias.at(-1).guerra?.extras ?? []);
  const groups = ["liviano", "medio", "fuerte"]
    .flatMap((k) =>
      ["uno", "dos", "no quiere", "quiere"].map((side) => [k, side]),
    )
    .map(([kind, side]) => {
      // The last week, which is when what they have has had time to matter.
      const all = seeds.flatMap((s) =>
        s.dias.slice(-7).flatMap((d) => d.guerra?.[`${kind}|${side}`] ?? []),
      );
      const book = {};
      for (const { cuentas } of all)
        for (const [what, n] of Object.entries(cuentas))
          book[what] = (book[what] ?? 0) + n;
      const of = (k) => sum(all.map((d) => d[k] ?? 0));
      const n = of("n");
      return {
        book,
        loyal: all.flatMap((d) => d.leales ?? []).filter((v) => v >= 0),
        n,
        days: all.length,
        per: (k) => of(k) / n,
        title: `${KINDS[kind]}, ${{ uno: "un pueblo", dos: "dos o más", quiere: "sale a fundar", "no quiere": "no sale a fundar" }[side]}`,
      };
    })
    .filter((g) => g.n && g.book.produce);
  if (!groups.length) return;
  const part =
    (...whats) =>
    (g) =>
      show((100 * sum(whats.map((k) => g.book[k] ?? 0))) / g.book.produce);
  const count = (of) => `${show(extras.filter(of).length)}`;
  section(
    many ? `El segundo pueblo: ${name}` : "El segundo pueblo",
    "La última semana. Quién sale a fundar se sortea: esas dos columnas comparan gente igual, lo logren o no.",
    table(
      ["", ...groups.map((g) => g.title)],
      [
        ["Caudillos por día", (g) => show(g.n / g.days)],
        ["Pueblos de cada uno", (g) => show(g.per("pueblos"))],
        ["Produce cada uno por día", (g) => show(g.book.produce / g.n)],
        ["Puntos desde que empezó", (g) => show(g.per("puntos"))],
        ["Soldados de cada uno", (g) => show(g.per("tropa"))],
        ["De ellos, en los otros pueblos", (g) => show(g.per("guardia"))],
        [
          "De cada 100 que produce, comida y sueldos de la tropa",
          part("comida de la tropa", "sueldos de la tropa"),
        ],
        ["De cada 100 que produce, fundar", part("fundar")],
        ["De cada 100 que produce, se pierde", part("se pierde")],
        [
          "Otros pueblos con la lealtad bajo 60",
          (g) =>
            g.loyal.length
              ? `${show((100 * g.loyal.filter((v) => v < 60).length) / g.loyal.length)} %`
              : "–",
        ],
      ].map(([what, of]) => [what, ...groups.map(of)]),
    ),
    table(
      [
        "Pueblos que se suman al primero",
        "Cuántos",
        "Los pierden",
        "Día en que los pierden, el del medio",
      ],
      ["ya lo tenía", "lo fundó", "lo tomó"].map((how) => {
        const lost = extras.filter((e) => e.origen === how && !e.sigue);
        return [
          how,
          count((e) => e.origen === how),
          `${lost.length}: ${lost.filter((e) => e.como === "se lo toman").length} tomados y ${lost.filter((e) => e.como !== "se lo toman").length} que dejan`,
          lost.length ? show(middle(lost.map((e) => e.pierde))) : "–",
        ];
      }),
    ),
  );
}
/** One column for each way of making many towns cost more: see frenos.mjs. */
function hoard() {
  const week = (r, key) => {
    const all = r.seeds.flatMap((s) =>
      s.dias.slice(-7).flatMap((d) => d.guerra?.[key] ?? []),
    );
    const n = sum(all.map((d) => d.n));
    return n ? { all, n, of: (k) => sum(all.map((d) => d[k])) / n } : undefined;
  };
  const per = (key, k) => (r) => {
    const g = week(r, key);
    if (!g) return "–";
    return k === "produce"
      ? show(sum(g.all.map((d) => d.cuentas.produce ?? 0)) / g.n)
      : show(g.of(k));
  };
  const loyal = (key) => (r) => {
    const l = (week(r, key)?.all ?? [])
      .flatMap((d) => d.leales)
      .filter((v) => v >= 0);
    const under = (n) => (100 * l.filter((v) => v < n).length) / l.length;
    return l.length
      ? `${show(mean(l))} · ${show(under(60))} % · ${show(under(30))} %`
      : "–";
  };
  const extras = (r) =>
    r.seeds.flatMap((s) => s.dias.at(-1).guerra?.extras ?? []);
  const lost = (how) => (r) =>
    show(extras(r).filter((e) => e.como === how).length / r.seeds.length);
  const top = (day) => (r) =>
    show(
      mean(r.seeds.map((s) => s.dias[day - 1]?.pueblos.mayores.pueblos ?? NaN)),
    );
  const out = (kinds) => (r) =>
    show(
      mean(
        r.seeds.map(
          (s) =>
            s.parte *
            (s.dias.at(-1).sitios?.afuera ?? []).filter(
              (o) => o.activo && kinds.includes(o.clase),
            ).length,
        ),
      ),
    );
  const sides = [
    ["un pueblo", "uno"],
    ["justo dos y los cuida", "justo dos, los cuida"],
    ["justo dos y no los cuida", "justo dos, no los cuida"],
    ["tres o más y los cuida", "tres o más, los cuida"],
    ["tres o más y no los cuida", "tres o más, no los cuida"],
  ];
  const groups = ["medio", "fuerte"].flatMap((kind) =>
    sides.map(([what, side]) => [`${KINDS[kind]}, ${what}`, `${kind}|${side}`]),
  );
  section(
    "Tener muchos pueblos",
    "Lo que no dice el día es de la última semana, por caudillo. Quién deja guarnición en los otros pueblos se sortea.",
    table(
      columns,
      [
        ["Freno", (r) => r.seeds[0].freno ?? "–"],
        ...[10, 17, 24].map((d) => [
          `Pueblos de los diez que más tomaron, día ${d}`,
          top(d),
        ]),
        [
          "El que más tiene, al final",
          (r) =>
            show(
              Math.max(
                ...r.seeds.map((s) => s.dias.at(-1).pueblos.mayor.pueblos),
              ),
            ),
        ],
        [
          "Pueblos de más que hubo",
          (r) => show(extras(r).length / r.seeds.length),
        ],
        ["Los toma otro en un sitio", lost("se lo toman")],
        ["Los libera un sitio y nadie entra", lost("lo libera un sitio")],
        ["Se sublevan solos", lost("se subleva solo")],
        ["Los dejan", lost("lo deja")],
        ...groups.flatMap(([what, key]) => [
          [`Produce por día: ${what}`, per(key, "produce")],
          [`Puntos: ${what}`, per(key, "puntos")],
        ]),
        ...groups
          .filter(([, key]) => !key.endsWith("uno"))
          .flatMap(([what, key]) => [
            [`Soldados afuera del primero: ${what}`, per(key, "guardia")],
            [`Lealtad ahí, bajo 60 y bajo 30: ${what}`, loyal(key)],
          ]),
        ["Sin pueblo y seguían jugando: casi no juega", out(["casual"])],
        [
          "Sin pueblo y seguían jugando: el resto",
          out(["liviano", "medio", "fuerte"]),
        ],
        [
          "Tratos que levantan un sitio",
          (r) =>
            show(
              mean(
                r.seeds.map(
                  (s) => s.parte * (s.dias.at(-1).sitios?.tratos ?? 0),
                ),
              ),
            ),
        ],
      ].map(([what, of]) => [what, ...runs.map(of)]),
    ),
  );
}
if (runs.some((r) => r.seeds[0].freno)) hoard();

/** Those who lost the only town they had, and how many soldiers somebody would
 * need to have before they may be besieged for it not to happen. */
function homeless(name, seeds) {
  const all = seeds.flatMap((s) =>
    (s.dias.at(-1).sitios?.sitios ?? []).filter((x) => !x.ciudad),
  );
  const falls = (x) => x.como === "tomado" || x.como === "libre";
  const out = all.filter((x) => x.unico && x.activo && falls(x));
  if (!out.length) return;
  const spread = (k) => {
    const l = out.map((x) => x[k]).filter((n) => n !== undefined);
    return l.length
      ? `${show(middle(l))} (de ${show(Math.min(...l))} a ${show(Math.max(...l))})`
      : "–";
  };
  const held = (x) => x.activo && x.unico;
  section(
    many
      ? `Los que pierden su único pueblo: ${name}`
      : "Los que pierden su único pueblo",
    `Son ${out.length} sitios a gente que seguía jugando, sin multiplicar por la parte que juega. El del medio, y entre qué dos números.`,
    table(
      ["Cómo estaban el día que los sitiaron", ""],
      [
        ["Soldados adentro", spread("tropa")],
        ["Soldados que pedía el cerco", spread("pide")],
        ["Soldados que acamparon", spread("acampan")],
        ["Vecinos", spread("gente")],
        [
          "Días desde que se les terminó la protección de bienvenida",
          spread("escudo"),
        ],
      ],
    ),
    "Si no se pudiera sitiar el único pueblo de quien sigue jugando mientras tenga menos de tantos soldados:",
    table(
      [
        "Soldados",
        "De esos pueblos, se salvan",
        "Sitios que no empiezan, de todos",
        "De ellos, los que igual aguantaban",
      ],
      [5, 10, 15, 20, 30].map((n) => {
        const spared = all.filter((x) => held(x) && x.tropa < n);
        return [
          n,
          `${out.filter((x) => x.tropa < n).length} de ${out.length}`,
          `${spared.length} de ${all.length}`,
          spared.filter((x) => !falls(x)).length,
        ];
      }),
    ),
  );
}
for (const { name, seeds } of runs) homeless(name, seeds);

/** What those who besiege spend, next to others who play as much. */
function war(name, seeds) {
  // Only since towns may be besieged.
  const days = seeds.flatMap((s) => {
    const first = s.dias.findIndex((d) =>
      Object.keys(d.guerra ?? {}).some((k) => k.endsWith("|sitia")),
    );
    return first < 0 ? [] : s.dias.slice(first);
  });
  const groups = Object.keys(KINDS)
    .flatMap((k) => [`${k}|sitia`, `${k}|resto`])
    .map((k) => {
      const all = days.flatMap((d) => d.guerra?.[k] ?? []);
      const book = {};
      for (const { cuentas } of all)
        for (const [what, n] of Object.entries(cuentas))
          book[what] = (book[what] ?? 0) + n;
      const [kind, side] = k.split("|");
      return {
        book,
        n: sum(all.map((d) => d.n)),
        title: `${KINDS[kind]}, ${side === "sitia" ? "sitia" : "no sitia"}`,
        troops: sum(all.map((d) => d.tropa)),
      };
    })
    .filter((g) => g.n && g.book.produce);
  if (!groups.length) return;
  const whats = new Set(
    groups.flatMap((g) => Object.keys(g.book)).filter(isPart),
  );
  const weight = (k) => sum(groups.map((g) => g.book[k] ?? 0));
  section(
    many ? `La guerra como gasto: ${name}` : "La guerra como gasto",
    "Desde el primer día con sitios, de cada 100 que produce cada uno. Lo que no es una orden sale de lo que su pueblo gasta por hora.",
    table(
      ["", ...groups.map((g) => g.title)],
      [
        ["Caudillos por día", (g) => show(g.n / days.length)],
        ["Soldados de cada uno", (g) => show(g.troops / g.n)],
        ["Produce cada uno por día", (g) => show(g.book.produce / g.n)],
        ...[...whats]
          .sort((a, b) => weight(b) - weight(a))
          .map((k) => [
            k[0].toUpperCase() + k.slice(1),
            (g) => show((100 * (g.book[k] ?? 0)) / g.book.produce),
          ]),
        [
          "Qué tan lleno está el galpón",
          (g) => `${show((100 * g.book.lleno) / g.book.horas)} %`,
        ],
      ].map(([what, of]) => [what, ...groups.map(of)]),
    ),
  );
}
for (const { name, seeds } of runs) {
  const last = seeds.map((s) => s.dias.at(-1).sitios).filter(Boolean);
  const all = last.flatMap((s) => s.sitios);
  if (!all.length) continue;
  const towns = all.filter((s) => !s.ciudad);
  const count = (list, how) => show(list.filter((s) => s.como === how).length);
  const time = (list, k) => {
    const l = list.map((s) => s[k]).filter((n) => n !== undefined);
    return l.length
      ? `${show(middle(l))} (de ${show(Math.min(...l))} a ${show(Math.max(...l))})`
      : "–";
  };
  const groups = [
    ["Hasta 150 vecinos", towns.filter((s) => s.gente <= 150)],
    ["De 151 a 400", towns.filter((s) => s.gente > 150 && s.gente <= 400)],
    ["Más de 400", towns.filter((s) => s.gente > 400)],
    ["De quien juega", towns.filter((s) => s.activo)],
    ["De quien dejó de jugar", towns.filter((s) => !s.activo)],
    ["Ciudades", all.filter((s) => s.ciudad)],
  ];
  section(
    many ? `Sitios: ${name}` : "Sitios",
    `Horas de reloj desde que acampan: la del medio, y entre qué dos números. Suma ${seeds.length > 1 ? `${seeds.length} semillas` : "una semilla"}, sin multiplicar por la parte que juega (una de cada ${seeds[0].parte}).`,
    table(
      [
        "Pueblos",
        "Sitios",
        "Tomados",
        "Libres",
        "Recuperados",
        "Levantados",
        "Siguen",
        "Soldados que acampan",
        "Pierde quien sitia",
        "Hasta cerrar",
        "Hasta sublevarse",
        "Hasta cambiar de dueño",
      ],
      groups.map(([what, l]) => [
        what,
        show(l.length),
        count(l, "tomado"),
        count(l, "libre"),
        count(l, "recuperado"),
        count(l, "levantado"),
        count(l, "sigue"),
        l.length ? show(middle(l.map((s) => s.acampan))) : "–",
        l.length
          ? `${show((100 * sum(l.map((s) => s.pierden))) / sum(l.map((s) => s.acampan)))} %`
          : "–",
        time(l, "cierra"),
        time(l, "alza"),
        time(
          l.filter((s) => s.como === "tomado"),
          "termina",
        ),
      ]),
    ),
  );
  const early = (s) =>
    s.como === "levantado" && s.hambre !== undefined && s.termina <= 12;
  section(
    many ? `La comida del campamento: ${name}` : "La comida del campamento",
    table(
      ["De los sitios que empiezan", "Cuántos"],
      [
        ["Pasan hambre en algún momento", (s) => s.hambre !== undefined],
        ["Pasan hambre en las primeras 12 horas", (s) => s.hambre <= 12],
        ["Se deshacen con hambre en las primeras 12 horas", early],
        [
          "Se deshacen con hambre más tarde",
          (s) => s.como === "levantado" && s.hambre !== undefined && !early(s),
        ],
        ["Reciben alguna carreta", (s) => s.vianda !== undefined],
        ["La reciben en las primeras 12 horas", (s) => s.vianda <= 12],
      ].map(([what, of]) => [
        what,
        `${show(all.filter(of).length)} de ${show(all.length)}`,
      ]),
    ),
    `La primera carreta llega a las ${time(
      all.filter((s) => s.vianda !== undefined),
      "vianda",
    )} horas.`,
  );
  war(name, seeds);
  second(name, seeds);
  const outs = last.flatMap((s) => s.afuera);
  const until = Math.max(
    ...last.flatMap((s) => s.sitios.map((c) => c.empieza)),
  );
  const weeks = [
    [0, 3],
    [3, 7],
    [7, 14],
    [14, 21],
    [21, 999],
  ].filter(([from]) => from <= until);
  const playing = outs.filter((o) => o.activo);
  section(
    many ? `Quedan sin nada: ${name}` : "Quedan sin nada",
    table(
      [
        "Días desde que se puede sitiar",
        "Sitios que empiezan",
        "Pueblos tomados",
        "Quedan sin ningún pueblo",
        "De ellos, seguían jugando",
        ...Object.values(KINDS),
        "Ya no jugaban",
      ],
      weeks.map(([from, to]) => {
        const within = (d) => d >= from && d < to;
        const gone = outs.filter((o) => within(o.dia));
        return [
          to > 99 ? `${from} o más` : `${from} a ${to}`,
          show(towns.filter((s) => within(s.empieza)).length),
          show(
            towns.filter(
              (s) => s.como === "tomado" && within(s.empieza + s.termina / 24),
            ).length,
          ),
          show(gone.length),
          show(gone.filter((o) => o.activo).length),
          ...Object.keys(KINDS).map((k) =>
            show(gone.filter((o) => o.activo && o.clase === k).length),
          ),
          show(gone.filter((o) => !o.activo).length),
        ];
      }),
    ),
    [
      playing.length
        ? `El primero que seguía jugando queda afuera ${show(Math.min(...playing.map((o) => o.dia)))} días después de que se puede sitiar.`
        : "Nadie que siguiera jugando quedó afuera.",
      `Se cerraron ${show(sum(last.map((s) => s.tratos)))} tratos.`,
    ].join(" "),
  );
}

const goods = [
  ...new Set(
    runs.flatMap(({ seeds }) =>
      seeds.flatMap((s) =>
        s.dias.flatMap((d) => Object.keys(d.comercio.productos)),
      ),
    ),
  ),
];
section(
  "Comercio entre caudillos",
  table(columns, [
    ["Tratos cerrados", ...total((d) => d.comercio.tratos)],
    ...goods.flatMap((g) => [
      [`${g}: volumen`, ...total((d) => d.comercio.productos[g]?.volumen ?? 0)],
      [
        `${g}: precio (lo que se da por cada uno)`,
        ...each(
          (s) =>
            sum(s.dias.map((d) => d.comercio.productos[g]?.precios ?? 0)) /
            (sum(s.dias.map((d) => d.comercio.productos[g]?.tratos ?? 0)) ||
              Number.NaN),
        ),
      ],
    ]),
    ["Peajes cobrados", ...total((d) => d.comercio.peajes)],
    ["Recursos que dejaron", ...total((d) => d.comercio.cobrado)],
  ]),
);
const crafts = runs.map(({ seeds }) =>
  seeds.map((s) => s.dias.at(-1).generos).filter(Boolean),
);
if (crafts.some((l) => l.length)) {
  const of = (read) =>
    crafts.map((l) => (l.length ? show(mean(l.map(read))) : "–"));
  const part = (read) =>
    of((g) => (100 * read(g)) / (g.pueblos || 1)).map((n) => `${n} %`);
  const NAMES =
    "tabaco, aguardiente, yerba, coca, tejidos, tasajo, efectos".split(", ");
  section(
    "Géneros y oficios, el último día",
    table(columns, [
      ["Pueblos activos que se miraron", ...of((g) => g.pueblos)],
      ["Con oficio de la tierra", ...part((g) => g.conOficio)],
      ["Su nivel", ...of((g) => g.niveles / (g.conOficio || 1))],
      [
        "Lo que da cada oficio por hora, con todo a favor",
        ...of((g) => g.daPorHora / (g.conOficio || 1)),
      ],
      ["Sin ningún vicio", ...part((g) => g.vicios[0])],
      ["Con tres", ...part((g) => g.vicios[3])],
      [
        "Con la mitad de la tropa sin ropa, o más",
        ...of((g) => (100 * g.sinRopa) / (g.conTropa || 1)).map(
          (n) => `${n} %`,
        ),
      ],
      [
        "Oro de más en sueldos, por hora y pueblo",
        ...of((g) => g.oroDeMas / g.pueblos),
      ],
      [
        "Armas más caras, en promedio",
        ...of((g) => 100 * g.recargo).map((n) => `${n} %`),
      ],
      ...NAMES.map((n, w) => [
        `Guardado por pueblo: ${n}`,
        ...of((g) => g.guardado[w] / g.pueblos),
      ]),
    ]),
  );
}
section(
  "Sequías",
  table(columns, [
    [
      "Parte del tiempo que un pueblo activo pasa sin lluvia",
      ...each(
        (s) =>
          (100 * sum(s.dias.map((d) => d.sequias.horas))) /
          (24 * sum(s.dias.map((d) => d.sequias.pueblos)) || 1),
      ).map((n) => `${n} %`),
    ],
    [
      "Provincias secas a la vez, el peor día",
      ...each((s) => Math.max(...s.dias.map((d) => d.sequias.provincias))),
    ],
  ]),
);

const counters = [
  ...new Set(
    runs.flatMap(({ seeds }) =>
      seeds.flatMap((s) => s.dias.flatMap((d) => Object.keys(d.servidor))),
    ),
  ),
]
  .filter((k) => !/^(entra|gasta):/.test(k))
  .sort();
section(
  "Lo que anota el servidor",
  "Cada mecánica nueva que lleve una cuenta aparece sola en esta lista. Acá los totales son de los que jugaron en la simulación.",
  table(
    columns,
    counters.map((k) => [
      `\`${k}\``,
      ...each((s) => sum(s.dias.map((d) => d.servidor[k] ?? 0))),
    ]),
  ),
);

for (const { name, seeds } of runs) {
  const faults = {};
  for (const s of seeds)
    for (const [k, n] of Object.entries(s.fallas))
      faults[k] = (faults[k] ?? 0) + n;
  const slow = Object.entries(seeds[0].tiempos)
    .map(([k, [n, ms, most]]) => [
      `\`${k}\``,
      show(n),
      show(ms / n),
      show(most),
    ])
    .sort(
      (a, b) =>
        Number(b[1].replace(/\D/g, "")) - Number(a[1].replace(/\D/g, "")),
    )
    .slice(0, 12);
  section(
    many ? `El servidor: ${name}` : "El servidor",
    Object.keys(faults).length
      ? `**Errores:**\n\n${table(
          ["Dónde", "Veces"],
          Object.entries(faults).map(([k, n]) => [
            k.replaceAll("|", "·"),
            show(n),
          ]),
        )}`
      : "Sin errores.",
    table(["Orden", "Veces", "Milisegundos", "La más lenta"], slow),
    `Conductas: ${seeds[0].conductas.map((c) => `${c.id} (${c.n})`).join(", ")}.${
      Object.keys(seeds[0].faltan).length
        ? ` Todavía no se pueden probar: ${Object.entries(seeds[0].faltan)
            .map(([k, ops]) => `${k} (falta ${ops.join(", ")})`)
            .join("; ")}.`
        : ""
    }`,
    `Lo que más se les negó:\n\n${table(
      ["Motivo", "Veces"],
      Object.entries(seeds[0].rechazos)
        .slice(0, 12)
        .map(([k, n]) => [k.replaceAll("|", "·"), show(n)]),
    )}`,
  );
}

if (value("papel")) {
  const [base] = JSON.parse(readFileSync(value("papel"), "utf8"));
  const end = one[0].dias.at(-1).pueblos.dia;
  const weeks = base.semanas.filter((w) => w.dia <= end + 1);
  const paper = (k) => show(sum(weeks.map((w) => w[k])));
  const at = weeks.at(-1) ?? {};
  section(
    "Al lado del modelo en papel",
    `El modelo de \`sitios.py\` (caso base) hasta el mismo día de la temporada, el ${show(at.dia)}.${base.sitios && !counters.some((k) => k.startsWith("sitio")) ? " Este servidor todavía no tiene sitios, así que las conquistas no se pueden comparar." : ""}`,
    table(
      ["", "En papel", ...runs.map((r) => r.name)],
      [
        [
          "Activos que quedan afuera",
          paper("afuera_act"),
          ...total((d) => everybody(d.pueblos.afuera)),
        ],
        ...Object.keys(KINDS).map((k) => [
          `— ${KINDS[k]}`,
          paper(`af_${k}`),
          ...total((d) => d.pueblos.afuera[k]),
        ]),
        [
          "Pueblos tomados a activos",
          paper("tomados_act"),
          ...total((d) => d.pueblos.deActivos),
        ],
        [
          "Pueblos tomados a idos",
          paper("tomados_inact"),
          ...total((d) => d.pueblos.deIdos),
        ],
        [
          "Pueblos de los diez mayores",
          show(at.top_pueblos),
          ...last((d) => d.pueblos.mayores.pueblos),
        ],
        [
          "Su tropa",
          show(at.top_tropa),
          ...last((d) => d.pueblos.mayores.tropa),
        ],
        [
          "Su tropa libre",
          show(at.top_libre),
          ...last((d) => d.pueblos.mayores.libre),
        ],
        [
          "Activos ese día",
          show(at.activos),
          ...last((d) => d.pueblos.activos).map((_, n) =>
            show(
              mean(
                runs[n].seeds.map(
                  (s) => s.parte * everybody(s.dias.at(-1).pueblos.activos),
                ),
              ),
            ),
          ),
        ],
      ],
    ),
  );
}
const text = `${out.join("\n\n")}\n`;
if (value("salida")) writeFileSync(value("salida"), text);
else process.stdout.write(text);
