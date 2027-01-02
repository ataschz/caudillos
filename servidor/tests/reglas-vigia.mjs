// Rules made up for the tests. Those of the real game are a secret.
const signal = (points, need, limit = 0, share = 0) => ({
  limit,
  need,
  points,
  share,
});
export const RULES = {
  alert: { declared: 30, orders: 20, score: 70, since: 1 },
  caps: {
    declarada: 50,
    entrada: 15,
    horario: 20,
    interfaz: 40,
    resto: 10,
    ritmo: 35,
  },
  declared: 12,
  families: 2,
  floor: 10,
  half: 14,
  queue: 60,
  signals: {
    cliente: signal(50, 5),
    distinto: signal(10, 5, 4),
    navegador: signal(5, 20, 0, 0.9),
    reaccion: signal(35, 10, 100),
    regular: signal(35, 15, 0.1),
    sinentrada: signal(40, 20, 60_000, 0.5),
    sininterfaz: signal(40, 10, 0, 0.5),
    sinmover: signal(10, 30, 0, 0.9),
    sinpausa: signal(20, 5, 3),
    sintetica: signal(15, 20, 2000, 0.5),
    webdriver: signal(50, 5),
  },
  since: 1,
  version: "prueba",
  watch: 30,
};
