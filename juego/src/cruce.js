import { bookLink } from "./ayuda.js";
import { safe } from "./game.js";

export function crossroads(on) {
  const enabled = () => on.state().cruce;
  const soldiers = (spare, key) =>
    ["Lanceros", "Fusileros", "Jinetes"]
      .map((kind, i) => {
        const field = key + "_" + i;
        return spare[i] || on.draft()[field] !== undefined
          ? `<label><span>${kind}</span><input type="number" inputmode="numeric" name="${field}" min="0" max="${spare[i]}" value="${Math.min(spare[i], Number(on.draft()[field]) || 0)}"><small>de ${spare[i]}</small></label>`
          : "";
      })
      .join("");
  const escort = (t, key, supply = false) => {
    if (!supply && !enabled()) return "";
    const rows = soldiers(on.spare(t), key);
    return rows
      ? `<details class="escolta" data-fold="guard_${key}" ${on.draft()["guard_" + key] ? "open" : ""}><summary>Sumar escolta</summary><p>Comen del galpón al salir y vuelven con lo que sobra. Sin escolta, los carreteros entregan la carga sin pelear. Si programás el envío y falta tropa o comida, salen solos y te avisan.</p>${key === "oferta" ? "<p>Guardá esa tropa en el pueblo hasta que acepten el trato.</p>" : ""}${rows}</details>`
      : "";
  };
  const chosen = (key, supply) => {
    const spare = key.startsWith("salida")
      ? (on.state().posts.find((p) => p.id === Number(key.slice(6)))
          ?.troops ?? [0, 0, 0])
      : on.spare(supply ?? on.town());
    const escolta = [0, 1, 2].map((i) =>
      Math.min(spare[i], Number(on.draft()[key + "_" + i]) || 0),
    );
    return (supply || enabled()) && escolta.some(Boolean) ? { escolta } : {};
  };
  function challenge(key) {
    const row = on.country().armies?.find((a) => String(a[0]) === key);
    if (!enabled() || !row?.[10]) return "";
    const t = on.town();
    const cart = row[10] === "carreta";
    const posts = (on.state().posts ?? []).filter(
      (p) =>
        [2, 4].includes(p.kind) &&
        !p.busy &&
        p.troops.reduce((a, b) => a + b, 0) > 1,
    );
    const other = posts
      .map((p) => {
        const key = "salida" + p.id;
        return `<details class="escolta" data-fold="${key}" ${on.draft()[key] ? "open" : ""}><summary>Desde ${safe(p.name)} (${p.x}, ${p.y})</summary><form class="army" data-form="cruce" data-march="${row[0]}" data-salida="${p.id}"><p>Dejá al menos un soldado de guardia. Vuelven acá con el botín. Salen con víveres del puesto. Quedan ${Math.floor(p.food)} antes de salir. Si llevan mucho, los de guardia pueden quedarse sin comida.</p>${soldiers(p.troops, key)}<button class="go" value="pelear">Pelear</button>${p.troops[2] ? '<button class="quiet" value="hostigar">Hostigar a caballo</button>' : ""}</form></details>`;
      })
      .join("");
    return `<form class="army" data-form="cruce" data-march="${row[0]}"><h3>Salir al cruce desde ${safe(t.name)}${bookLink("cruce")}</h3>
      <p>Podés salir hasta ${on.rule(592)} veces contra el mismo viaje. Si no llegan a tiempo, se quedan en casa. Al salir perdés la protección de bienvenida.</p>
      ${cart ? `<p class="why">Es bandidaje. Perdés ${on.rule(588)} de respeto y ${on.rule(589)} de reputación con la ciudad. Si hay escolta, pelea.</p>` : ""}
      ${on.troops(t)}
      <p>La pelea se resuelve en el acto. Si ganás, te llevás el botín.</p>
      <button class="go" value="pelear">Pelear</button>
      <p>Solo a caballo. Sacan víveres y animales. Si los persiguen, pelean. Aun sin caballería, la infantería puede causar bajas.</p>
      <button class="quiet" value="hostigar">Hostigar</button></form>${other}`;
  }
  function guard(key) {
    const data = enabled();
    if (!data) return "";
    const active = data.places.includes(key);
    return `<div class="guardia-cruce"><label><input type="checkbox" data-guardia="${key}" ${active ? "checked" : ""}><span>Detener chasquis</span></label>
    <p>Hasta ${on.rule(580)} leguas. Si agarran uno, leés el mensaje en tu pueblo. ${bookLink("cruce", "Más en la cartilla")}</p></div>`;
  }
  function letters() {
    return (
      enabled()
        ?.letters.map(
          (
            m,
          ) => `<section class="guardia-cruce"><h3>Chasqui de ${safe(m.user ?? "otro caudillo")}</h3>
    <p>Va a ${m.to ? safe(m.to) + " " : ""}(${m.x}, ${m.y}). ${safe(m.message)}</p>
    <p>Si no decidís en ${on.clock(m.until)}, sigue solo. Si lo retenés, el dueño pierde el chasqui y vos perdés la protección de bienvenida.</p>
    <button class="go" data-leer="${m.id}">Dejarlo seguir</button>
    <button class="quiet" data-retener="${m.id}">Retenerlo</button></section>`,
        )
        .join("") ?? ""
    );
  }
  function action(d) {
    if (d.leer || d.retener)
      return {
        op: "chasquidetenido",
        march: Number(d.leer || d.retener),
        retener: !!d.retener,
      };
    if (d.alcruzarse)
      return {
        op: "alcruzarse",
        march: Number(d.alcruzarse),
        volver: d.volver === "1",
      };
  }
  function answer(m) {
    if (
      !enabled() ||
      ["chasqui", "comercio", "venta", "abasto", "vuelta"].includes(m.kind)
    )
      return "";
    return `<div class="guardia-cruce"><p>Si les salen al cruce, ${m.volver ? "vuelven" : "pelean"}.</p><button class="quiet" data-alcruzarse="${m.id}" data-volver="${m.volver ? "0" : "1"}">${m.volver ? "Que peleen" : "Que vuelvan"}</button></div>`;
  }
  return { escort, chosen, guard, action, letters, answer, challenge };
}
