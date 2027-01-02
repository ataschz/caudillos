// Whoever founded several towns while it only took a cart keeps one. Here they
// are side by side, with what would move to each and what would be lost. The
// server decides all of it: see servidor/src/eleccion.ts.
const KEY = "caudillos-eleccion",
  TITLE = "Elegí tu pueblo";
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Whether the sheet was already opened by itself today, in this browser. */
function greeted(store, day) {
  try {
    if (store().getItem(KEY) === day) return true;
    store().setItem(KEY, day);
  } catch {}
  return false;
}

/** What the board and the reports need. `on` gives what the board knows. */
export function choosing(on) {
  const { clockTag, fmt, icon, loot, party, plural, safe } = on;
  let page = null;
  const about = () => on.state()?.eleccion;
  const named = (id) =>
    safe(on.state().towns.find((t) => t.id === id)?.name ?? "");
  const late = (e) => e.until <= on.now();
  /** Mares, horses and mules in words. */
  const animals = ([mares, horses, mules]) =>
    [
      mares && plural(mares, "yegua", "yeguas"),
      horses && plural(horses, "caballo", "caballos"),
      mules && plural(mules, "mula", "mulas"),
    ]
      .filter(Boolean)
      .join(", ");
  const row = (name, value) => `<li><span>${name}</span><b>${value}</b></li>`;

  /** What they have to know before anything else, over the rest of the board. */
  function card() {
    const e = about();
    if (!e) return "";
    const stays = named(e.town || e.gana);
    const [title, text] = late(e)
      ? [
          `Te quedás con ${stays}`,
          "Hay una batalla. Cuando termine, todo se muda.",
        ]
      : e.town
        ? [
            `Te quedás con ${stays}`,
            `La mudanza es en ${clockTag(e.until)}. Hasta entonces lo podés cambiar.`,
          ]
        : [
            TITLE,
            `Te quedás con uno de los que fundaste con carretas. Hay tiempo por ${clockTag(e.until)}. Si no elegís, queda ${stays}.`,
          ];
    return `<section class="alarm event elect">${icon}<div><h3>${title}</h3><small>${text}</small>
      ${late(e) ? "" : `<button class="${e.town ? "quiet" : "go"}" data-elect="ver">${e.town ? "Ver o cambiar" : "Comparar y elegir"}</button>`}</div></section>`;
  }

  /** One of the towns, if it were the one that stays. */
  function option(o, e) {
    const t = on.state().towns.find((t) => t.id === o.town);
    if (!t) return "";
    const picked = e.town === o.town,
      others = e.opciones.filter((p) => p.town !== o.town),
      herd = animals(o.animales),
      left = [
        `Las obras de ${others.map((p) => named(p.town)).join(" y ")}`,
        o.pierde.gente &&
          `${plural(o.pierde.gente, "vecino", "vecinos")} sin lugar en las casas`,
      ].filter(Boolean);
    return `<article class="${picked ? "picked" : ""}"><h2>${safe(t.name)}</h2>
      <ul>${row("Comandancia", t.levels[0])}${row("Niveles de obras", fmt(sum(t.levels)))}${row("Gente", fmt(t.people + t.mouths))}${row("Da por hora", fmt(sum(t.gives) * on.pace()))}</ul>
      <h3>Se muda acá</h3>
      <p>${o.gente ? plural(o.gente, "vecino", "vecinos") : "Ningún vecino: no hay lugar en las casas"}${herd ? `, ${herd}` : ""}</p>
      ${sum(o.troops) ? party(o.troops) : ""}${loot(o.loot)}
      <h3>Se pierde</h3>
      <p>${left.join(" y ")}.</p>${sum(o.pierde.loot) ? `<p>No entra en el galpón:</p>${loot(o.pierde.loot)}` : ""}
      <button class="${picked ? "" : "primary"}" data-elect="${o.town}" aria-pressed="${picked}">${picked ? "Elegido" : `Quedarme con ${safe(t.name)}`}</button></article>`;
  }
  function sheet() {
    const e = about();
    if (!e || late(e))
      return "<p>Ya no hay nada que elegir. Lo que pasó está en tus partes.</p>";
    return `<p>Cuando fundar costaba una carreta, algunos levantaron varios pueblos. Hoy cuesta mucho más. Para que todos jueguen parejo, de esos pueblos cada uno se queda con uno solo. Los que fundaste con una expedición y las ciudades no entran en la cuenta.</p>
      <p class="when">${e.town ? `Te quedás con <b>${named(e.town)}</b>.` : `Si no elegís, queda <b>${named(e.gana)}</b>, el de más niveles.`} La mudanza es en ${clockTag(e.until)}. Hasta entonces podés cambiar.</p>
      <div class="sides">${e.opciones.map((o) => option(o, e)).join("")}</div>
      <p class="why">Las cuentas son con lo que hay hoy.</p>
      <h3>Qué se muda siempre</h3>
      <p>Toda la tropa, los cañones, los animales, los chasquis, los heridos y tu caudillo. Los recursos, hasta el doble de lo que guarda el galpón. Los vecinos, hasta llenar las casas. Lo que está en viaje llega al pueblo que queda, y los puestos, los envíos y la tropa prestada siguen desde ahí.</p>
      <h3>Qué se pierde</h3>
      <p>Las obras hechas, con su capilla y las mejoras de su herrería. Las que están en marcha devuelven la mitad. Los tratos se cierran y te devuelven lo ofrecido. Si hay una batalla, se espera a que termine.</p>
      <h3>Qué queda en el lugar</h3>
      <p>Una ruina en el mapa. Nadie puede saquearla ni ocuparla, y cualquiera puede fundar ahí con una expedición.</p>`;
  }
  /** The sheet, if it is the one on screen. */
  function draw() {
    if (page?.isConnected) page.innerHTML = sheet();
  }
  function open() {
    on.modal(TITLE, "eleccion", "<div></div>");
    page = document.querySelector("#dialog.eleccion > div");
    page.onclick = (e) => {
      const { elect } = e.target.closest("[data-elect]")?.dataset ?? {};
      if (!elect || Number(elect) === about()?.town) return;
      on.send({ op: "elegir", town: Number(elect) }, () => {
        draw();
        on.notice(`Te quedás con ${on.plain(Number(elect))}.`);
      });
    };
    draw();
  }

  /** What got to the town that stays, and what did not fit in it. */
  function moved(r) {
    const herd = animals(r.animales);
    return `<p>${plural(r.gente, "vecino", "vecinos")}${herd ? `, ${herd}` : ""}</p>${sum(r.troops) ? party(r.troops) : ""}${loot(r.loot)}
        ${r.pierde.gente ? `<p>${plural(r.pierde.gente, "vecino no tenía", "vecinos no tenían")} lugar en las casas y se ${r.pierde.gente === 1 ? "fue" : "fueron"}.</p>` : ""}${sum(r.pierde.loot) ? `<p>No entró en el galpón:</p>${loot(r.pierde.loot)}` : ""}`;
  }

  return {
    card,
    draw,
    moved,
    open,
    sheet,
    /** The first time of each day, until they choose. */
    greet(store = () => localStorage) {
      const e = about();
      if (!e || e.town || late(e)) return false;
      if (greeted(store, new Date().toDateString())) return false;
      open();
      return true;
    },
    headline(r) {
      if (r.kind !== "eleccion") return;
      const place = safe(r.place ?? "");
      return {
        aviso: "Hay que elegir con qué pueblo te quedás",
        carretas: `Te devolvimos lo que costó ${r.n > 1 ? "cada carreta" : "tu carreta"}`,
        hecho: `Todo se mudó a ${place}`,
        ultimo: `Último día: ${r.yours ? "te quedás" : "si no elegís, te quedás"} con ${place}`,
      }[r.que];
    },
    detail(r) {
      if (r.kind !== "eleccion") return;
      const open =
        about() && !late(about())
          ? '<button class="go" data-elect="ver">Comparar los pueblos</button>'
          : "";
      if (r.que === "aviso")
        return `<p>De los pueblos que fundaste con carretas te quedás con uno. Tenés tiempo hasta ${on.day(r.until)}.</p>${open}`;
      if (r.que === "ultimo")
        return `<p>La mudanza es ${on.day(r.until)}. Hasta entonces lo podés cambiar.</p>${open}`;
      if (r.que === "carretas")
        return `<p>Las carretas de colonos de antes ya no fundan. Lo que costaban está en ${safe(r.place)}.</p>${loot(r.loot)}`;
      const names = r.left.map(safe);
      return `<p>${names.join(" y ")} ${names.length > 1 ? "quedaron abandonados" : "quedó abandonado"}. Lo que llegó a ${safe(r.place)}:</p>${moved(r)}`;
    },
  };
}

/** What is said of a free place where there was a town. */
export const ruinAt = (country, x, y) =>
  (country.ruinas ?? []).find((r) => r[0] === x && r[1] === y);
