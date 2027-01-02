// The medals that the team gives, for the server, the game and the admin. The
// server keeps the key of each one. Whoever wants another only adds it here and
// draws it in juego/src/insignia.js.

/** What everybody reads, by its key. */
export const MEDALS = {
  colaborador: "Colaborador",
  cazador: "Cazador de bugs",
};
/** The first there was, and the one of who had one before there were more. */
export const FIRST_MEDAL = "colaborador";
export const isMedal = (kind) =>
  typeof kind === "string" && Object.hasOwn(MEDALS, kind);
