// How the last order was given, for the server to tell a person from a program:
// see servidor/src/vigia.ts. It says whether there was a hand and how long ago.
// Never which key, where on the screen nor what was written.

/** A phone, a keyboard or a screen reader never move a mouse, and are fine. */
export function hands(root, clock = () => performance.now()) {
  let hand = null,
    kind = "",
    moved = false,
    faked = false;
  const real = (what) => (e) => {
    if (!e.isTrusted) return;
    hand = clock();
    if (what) kind = what(e);
  };
  const listen = (name, heard) =>
    root.addEventListener(name, heard, { capture: true, passive: true });
  listen("pointermove", (e) => {
    if (e.isTrusted) moved = true;
  });
  listen(
    "pointerdown",
    real((e) => e.pointerType),
  );
  listen(
    "keydown",
    real(() => "tecla"),
  );
  listen("click", (e) => {
    if (e.isTrusted) hand = clock();
    else faked = true;
  });
  return () => {
    const told = {
      mano: hand === null ? -1 : Math.round(clock() - hand),
      maquina: navigator.webdriver === true,
      falsa: faked,
      quieta: kind === "mouse" && !moved,
    };
    moved = faked = false;
    return told;
  };
}
