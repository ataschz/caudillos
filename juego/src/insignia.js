// The medals of those who give a hand with the game, on a ribbon: silver for who
// builds it with us, and violet with a bug for who hunts them. They are honour
// alone. They belong to the account and only the team gives them. The large ones
// come out of tools/insignia.mjs.
import { FIRST_MEDAL, isMedal, MEDALS } from "../../reglas/medallas.js";
import { safe } from "./game.js";

/** Whoever has one, by their name in lower case: which, and what they did. */
let worn = new Map();
/** The server says who has them, all at once: they are few. */
export const award = (medals) => {
  worn = new Map(
    (medals ?? []).map(({ kind, text, user }) => [
      user.toLowerCase(),
      // An older server has only the first one, and a newer one may have more.
      { kind: isMedal(kind) ? kind : FIRST_MEDAL, text },
    ]),
  );
};
const medalOf = (user) => worn.get(user?.toLowerCase());
/** What their medal says, or nothing if they have none. */
export function meritOf(user) {
  const medal = medalOf(user);
  return medal ? MEDALS[medal.kind] + (medal.text && `: ${medal.text}`) : "";
}

/** The small ones. Each has its own shape: the colour alone does not tell them
 * apart for everybody. */
const DRAWN = {
  colaborador: `<path d="M3.5 0h9v5L8 8 3.5 5Z" fill="#4f8db8"/><path d="M6.3 0h3.4v6.5H6.3Z" fill="#fbf6e8"/><circle cx="8" cy="10.6" r="4.9" fill="#e9e6dd" stroke="#3a332a"/><path d="M5.1 11.7A3.2 3.2 0 0 0 10.9 11.7" fill="none" stroke="#9a958a"/><path d="M6 12.9Q6.2 9.3 10 8.3 10 11.6 6 12.9Z" fill="#4a4338"/>`,
  cazador: `<path d="M3.5 0h9v3L8 5.4 3.5 3Z" fill="#6b3fa0"/><path d="M6.3 0h3.4v4.6H6.3Z" fill="#fbf6e8"/><path d="M1.4 6.6 5 8.6M.8 10.6H5M1.6 15 5 12.6M14.6 6.6 11 8.6M15.2 10.6H11M14.4 15 11 12.6" fill="none" stroke="#8d5fc9" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="8" cy="10.8" rx="4" ry="4.7" fill="#a577e0" stroke="#33184f"/><path d="M4.4 8.8Q8 10.2 11.6 8.8M8 9.5V15.2" fill="none" stroke="#33184f"/><path d="M6.3 11.7h.01M9.7 11.7h.01" stroke="#f3e9ff" stroke-width="1.5" stroke-linecap="round"/>`,
};
/** What each kind adds to the class of all that is drawn for it. */
const skin = (user) => {
  const { kind } = medalOf(user);
  return kind === FIRST_MEDAL ? "" : ` ${kind}`;
};
/** The small one, to go next to their name. Its words come out with the mouse
 * and with the finger. */
export const insignia = (user) => {
  const said = safe(meritOf(user));
  return said
    ? `<i class="insignia${skin(user)}" role="img" aria-label="${said}" data-tip="${said}"><svg viewBox="0 0 16 16" aria-hidden="true">${DRAWN[medalOf(user).kind]}</svg></i>`
    : "";
};
/** Their picture in a frame of its metal, with the medal hanging from it. */
export const decorated = (user, picture) =>
  meritOf(user)
    ? `<span class="condecorado${skin(user)}">${picture}${insignia(user)}</span>`
    : picture;
/** The same in words, where there is room for them. With the large medal, if
 * asked for: `.medalla` draws it at any size. */
export const merit = (user, large = false) =>
  meritOf(user)
    ? `<p class="merito">${large ? `<i class="medalla${skin(user)}"></i>` : insignia(user)}<span>${safe(meritOf(user))}</span></p>`
    : "";
