// For simulacion.test.mjs: it asks for something that no server has.
export default {
  chance: { casual: 1, fuerte: 1, liviano: 1, medio: 1 },
  id: "inventada",
  ops: ["esto-no-existe"],
  visit: () => Promise.reject(new Error("No tenía que jugar")),
  what: "No existe",
};
