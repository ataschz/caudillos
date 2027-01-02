// The door of the «Cartilla del caudillo»: which addresses belong to it, and how
// it opens over the game. The pages are only fetched when somebody opens them
// (src/estante.js), and they are kept by the browser from then on.
export const TITLE = "Cartilla del caudillo";
const HOME = "caudillos.xyz";
/** Where the service worker looks without a connection: public/avisos.js. */
const SHELF = "cartilla-1";

/** The page that an address asks for, "" for the cover, or null if it is not
 * of the Cartilla. */
export function pageIn(address, here = location.href) {
  try {
    const { hash, host, pathname } = new URL(address, here);
    if (![HOME, `www.${HOME}`, new URL(here).host].includes(host)) return null;
    const [, id = ""] = /^\/cartilla(?:\/([\w-]*))?\/?$/.exec(pathname) ?? [
      ,
      null,
    ];
    return id === null ? null : id && id + hash;
  } catch {
    return null;
  }
}
/** The address to share. */
export const addressOf = (id) => `https://${HOME}/cartilla${id && `/${id}`}`;
/** The page that the game was asked to open with, told only once: until then it
 * stays in the address, in case the game has to load again. `what` may also be
 * the Crónica, which has no pages to choose from. */
export function requested(what = "cartilla") {
  const url = new URL(location.href),
    id = url.searchParams.get(what);
  if (id === null) return null;
  url.searchParams.delete(what);
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  return /^[\w-]*$/.test(id) ? id : "";
}
/** What was read stays to be read without a connection, also with the game
 * closed. Nobody waits for it, and it may fail. */
async function shelve(id) {
  try {
    const shelf = await caches.open(SHELF);
    await shelf.add(`/cartilla${id && `/${id}`}`);
    if (!(await shelf.match("/cartilla"))) await shelf.add("/cartilla");
  } catch {}
}

/** `ready()` says whether there is a game to open it over, and `reading()` the
 * world it talks about. `go` takes to the screen of a button. `from` says what to
 * go back to from what a link opened, if it is not the game. */
export function handbook({
  modal,
  icon,
  leave,
  ready,
  reading,
  go,
  notice,
  from,
}) {
  let asked = 0;
  async function open(to = "", back = leave) {
    const mine = ++asked;
    const sheet = (title, body) => modal(title, "cartilla", body);
    sheet(TITLE, '<p role="status">Abriendo la cartilla…</p>');
    const here = document.querySelector("#dialog").firstChild;
    try {
      const [{ pagesIn, shelf, stageOf }, facts] = await Promise.all([
        // After a new version this file may have another name.
        import("./estante.js").catch(() => {
          throw new Error(
            "No pudimos abrir la cartilla. Fijate si tenés conexión, o recargá el juego.",
          );
        }),
        reading(),
      ]);
      const [pages, stage] = await Promise.all([
        pagesIn(facts.realm),
        stageOf(facts.revision, facts.now),
      ]);
      // Something else took the screen in the meantime.
      if (mine !== asked || !here.isConnected) return;
      shelf({
        ...facts,
        address: addressOf,
        back,
        guest: back !== leave,
        go(where) {
          leave();
          go(where);
        },
        icon,
        notice,
        pages,
        read: shelve,
        sheet,
        stage,
        title: TITLE,
      }).open(to);
    } catch (err) {
      if (mine !== asked || !here.isConnected) return;
      leave();
      notice(err.message, 6000);
    }
  }
  // Every link of the game to it, wherever it is: a question, the text of
  // another page or something said in the chat.
  addEventListener(
    "click",
    (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.("a[href]");
      // The pages that are already open turn by themselves.
      if (!link || link.closest("#dialog.cartilla") || !ready()) return;
      const to = pageIn(link.href);
      if (to === null) return;
      e.preventDefault();
      e.stopPropagation();
      open(to, from?.(link));
    },
    true,
  );
  return { open };
}
