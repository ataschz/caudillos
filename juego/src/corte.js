// What is said when the game stops hearing from the server.
/** With internet and a server that fails or takes too long, it is not the
 * connection of the player. */
export function mute(status, cause, online = true) {
  if (!online) return false;
  return (
    status >= 500 ||
    cause?.name === "TimeoutError" ||
    // It answered something that is not of the game, like the page of an error.
    (status > 0 && cause?.name === "SyntaxError")
  );
}
export const CUTS = {
  away: { said: "Sin conexión.", back: "Volvió la conexión." },
  mute: { said: "El juego no contesta.", back: "El juego volvió a contestar." },
};
