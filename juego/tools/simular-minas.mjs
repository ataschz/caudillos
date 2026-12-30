import { readFileSync } from "node:fs";
const { exports: engine } = new WebAssembly.Instance(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const rule = (op, a, b = 0, c = 0) => engine.rule(op, a, b, c, 0, 0);
function season(interval, days, mode) {
  const works = [
    0, 5, 9, 1, 2, 3, 4, 10, 6, 7, 8, 1, 2, 3, 4, 10, 11, 12, 13, 14, 20, 21, 2,
    1, 3, 4, 10,
  ].map((id, i) => ({ id, level: i < 7 ? 1 : 0, wear: 0, until: 0 }));
  const stock = [500, 500, 500, 500, 500],
    output = [0, 0],
    trade = [0, 0];
  let queue = [];
  for (let h = 0; h < 2160; h++) {
    while (queue.length && queue[0].end <= h) queue.shift().work.level++;
    if (h % interval === 0) {
      for (const w of works)
        if (mode === 2 && w.wear >= 0.35 && h >= w.until) w.until = h + 7 * 24;
      for (const w of [...works].sort((a, b) => a.level - b.level)) {
        if (queue.length === 2) break;
        if (
          w.level === 10 ||
          queue.some((q) => q.work === w) ||
          (!mode && w.wear === 1)
        )
          continue;
        const left = stock.map((s, r) => s - rule(1, w.id, w.level + 1, r));
        const rate = rule(81, works[2].level, h / 24);
        const bought = [0, 0];
        for (const r of [2, 3])
          for (const src of [0, 1, 4]) {
            if (left[r] >= 0) break;
            const give = Math.min(
              Math.ceil(-left[r] / rate),
              Math.max(0, Math.floor(left[src])),
            );
            left[src] -= give;
            left[r] += Math.floor(give * rate);
            bought[r - 2] += Math.floor(give * rate);
          }
        if (left.some((x) => x < 0)) continue;
        stock.splice(0, 5, ...left);
        trade.forEach((v, i) => (trade[i] = v + bought[i]));
        queue.push({
          work: w,
          end:
            (queue.at(-1)?.end ?? h) +
            rule(2, w.id, w.level + 1, works[0].level) / 3600,
        });
      }
    }
    for (const w of works) {
      const r = [1, 2, 3, 4, 10].indexOf(w.id);
      if (!w.level || r < 0) continue;
      let amount = rule(3, r, w.level);
      if (r === 2 || r === 3) {
        if (h < w.until) {
          w.wear = Math.max(0, w.wear - 1 / 720);
          continue;
        }
        const factor = 1.1 ** (w.level - 1);
        const step = (mode ? 1 / factor : factor) / (days * 24);
        const active = Math.min(1, (1 - w.wear) / step);
        const floor = 0.2 + 0.03 * (w.level - 1);
        amount *= mode
          ? floor + (1 - floor) * active * (1 - w.wear - (step * active) / 2)
          : active;
        w.wear = Math.min(1, w.wear + step);
        output[r - 2] += amount;
      }
      stock[r] = Math.min(rule(4, works[1].level), stock[r] + amount);
    }
  }
  return [
    ...output.map(Math.round),
    ...trade,
    ...[3, 4].map((id) =>
      works
        .filter((w) => w.id === id)
        .map((w) => w.level)
        .join("/"),
    ),
  ];
}
console.log(`## Simulación de 90 días · #152

Pueblo aislado, mundo normal, terreno medio sin variación local. Cada visita encarga hasta dos obras en serie, prioriza los niveles bajos y cambia comida, madera o cuero por el oro y la piedra que falten para construir. En descanso, cada edificio para siete días al alcanzar 35 % de desgaste y vuelve en la siguiente visita habilitada. Se mide extracción bruta antes del tope del galpón y compras recibidas en el mercado propio.

Modelo acotado de 27 edificios con lotes de primer pueblo, 500 de cada recurso y los siete primeros edificios del modelo a nivel 1. Usa producción, costos, tiempos, almacenamiento y cambio del motor, con pasos horarios. Presupone personal suficiente y lotes habilitados. Omite negocios, sueldos, consumo, ataques y bonificaciones. Las compras cubren solo obras. No estima toda la economía de la temporada.

| Visita | Tierra | Regla | Oro | Piedra | Compra oro | Compra piedra | Niveles minas | Niveles canteras |
|---|---|---|---:|---:|---:|---:|---|---|`);
for (const interval of [1, 12, 24])
  for (const days of [70, 140])
    for (const mode of [0, 1, 2])
      console.log(
        "| " +
          [
            interval + " h",
            days === 70 ? "Pampa" : "Sierra",
            ["Agotamiento", "Continua", "Descanso"][mode],
            ...season(interval, days, mode),
          ].join(" | ") +
          " |",
      );
