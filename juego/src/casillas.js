// The boxes of the board where something is written. The board is drawn again
// with every key and every news of the world, so the box in use has to stay: a
// new one would begin with the cursor at the start and close the keyboard. A
// list that is open would close before anybody chose.

const WRITTEN = /^(number|text|time)$/,
  LIST = "select-one";

/** The way down to a node from the box that holds it all. */
function trail(node, top) {
  const way = [];
  for (let n = node; n !== top; n = n.parentNode) {
    if (!n) return null;
    way.unshift(n);
  }
  return way;
}
function dress(old, fresh) {
  for (const { name } of [...old.attributes])
    if (!fresh.hasAttribute(name)) old.removeAttribute(name);
  // What a box began with says nothing to whoever is writing in it.
  for (const { name, value } of [...fresh.attributes])
    if (name !== "value" && old.getAttribute(name) !== value)
      old.setAttribute(name, value);
}
/** Puts `page` in `board` around `box`, which never leaves its place. Returns
 * the box that it would have had there, or nothing if there is no such box and
 * the board is as it was. */
export function around(board, page, box) {
  const kind = box.type === LIST ? "select" : "input",
    twin = page.querySelector(`${kind}[name="${box.name}"]`);
  if (twin?.type !== box.type) return null;
  const ours = trail(box, board),
    theirs = trail(twin, page);
  if (
    ours?.length !== theirs.length ||
    ours.some((n, i) => n.nodeName !== theirs[i].nodeName)
  )
    return null;
  ours.forEach((old, i) => {
    const fresh = theirs[i],
      all = [...fresh.parentNode.childNodes],
      at = all.indexOf(fresh);
    dress(old, fresh);
    for (const n of [...old.parentNode.childNodes]) if (n !== old) n.remove();
    old.before(...all.slice(0, at));
    old.after(...all.slice(at + 1));
  });
  return twin;
}
/** What a box shows when nobody is writing in it. To whoever enters, a zero is
 * only in the way: written before or after it, a 12 would be a 120 or a 012. */
const rest = (box, value, inside) => {
  const zero = inside && box.type === "number" && Number(value) === 0,
    text = zero ? "" : value;
  if (box.value !== text) box.value = text;
};

const filled = new WeakMap();
/** Fills a list of things to choose, only if something in it changed. If it is
 * filled again while open, Firefox forgets what was marked and stays as it was,
 * and Android draws the list anew under the finger. */
export function listing(select, html, value) {
  const was = filled.get(select);
  if (was?.html !== html) select.innerHTML = html;
  if (was?.html !== html || was.value !== value) select.value = value;
  filled.set(select, { html, value });
}

/** What can be chosen in a list, whatever is chosen now. */
const choices = (list) =>
  list.innerHTML.replace(/ selected(="")?/g, "").replace(/\s+/g, " ");
/** Leaves a list as its twin, touching only what changed: it may be open. */
function match(list, twin) {
  const { value } = twin;
  if (choices(list) !== choices(twin)) list.innerHTML = twin.innerHTML;
  if (list.value !== value) list.value = value;
}

/** A box for an amount. Those of the chat are of text, for their own reasons. */
const amount = ({ type, inputMode }) =>
  type === "number" || inputMode === "numeric";
/** Whoever enters a box for an amount finds all of it marked, so that what they
 * write takes its place, and a second touch leaves the cursor where it falls.
 * It is not entering that the board is drawn again, or that the window is back.
 * Returns what gives the focus back to a box without marking it. */
export function marking(root) {
  // Where the focus was as the finger came down, and the box nobody left.
  let before = null,
    kept = null,
    giving = false;
  root.addEventListener("pointerdown", () => {
    before = document.activeElement;
  });
  root.addEventListener("focusin", ({ target }) => {
    if (amount(target) && !giving && target !== kept) target.select();
    kept = null;
  });
  root.addEventListener("focusout", ({ target }) => {
    kept = document.activeElement === target ? target : null;
  });
  // The browser places the cursor after giving the focus, or even after the
  // click if it was still marked from the last time, and that unmarks it.
  root.addEventListener("click", ({ target }) => {
    if (amount(target) && target !== before)
      setTimeout(() => document.activeElement === target && target.select());
  });
  return (box, how) => {
    giving = true;
    box?.focus(how);
    giving = false;
  };
}

/** `render` gives the board as text, and `about` what it is about: with
 * something else in it, what was being written there is not worth keeping. */
export function boxes(board, { render, about }) {
  // The box being written in and what the board was about.
  let writing = null;
  const mold = (html) => {
    const page = document.createElement("template");
    page.innerHTML = html;
    for (const n of page.content.querySelectorAll('input[type="number"]'))
      n.inputMode = "numeric";
    return page.content;
  };
  const busy = (box) => writing?.box === box && writing.about === about();

  board.addEventListener(
    "input",
    ({ target }) => {
      if (WRITTEN.test(target.type)) writing = { box: target, about: about() };
    },
    // Before the board is drawn again because of it.
    true,
  );
  // Every number is whole, and in the game a point only parts the thousands.
  board.addEventListener("beforeinput", (e) => {
    if (
      e.target.type === "number" &&
      e.inputType === "insertText" &&
      /\D/.test(e.data ?? "")
    )
      e.preventDefault();
  });
  board.addEventListener("focusin", ({ target }) => {
    if (target.type === "number") rest(target, target.value, true);
  });
  // Now it says what counts: never more than there is, nor nothing at all. The
  // rest of the board stays, or the button being touched would go away.
  board.addEventListener("focusout", ({ target }) => {
    const wrote = busy(target);
    writing = null;
    if (target.type !== "number" || !(wrote || target.value === "")) return;
    const twin = mold(render()).querySelector(`input[name="${target.name}"]`);
    if (twin) rest(target, twin.value, false);
  });

  // Once the zero is out of the way.
  const resume = marking(board);

  /** Draws the board. Says whether whoever was writing goes on as they were. */
  function draw() {
    const page = mold(render()),
      box = document.activeElement;
    const list = box?.type === LIST;
    if (board.contains(box) && box.name && (list || WRITTEN.test(box.type))) {
      const twin = around(board, page, box);
      if (twin) {
        if (list) match(box, twin);
        else if (!busy(box)) rest(box, twin.value, true);
        return true;
      }
    }
    board.replaceChildren(page);
    return false;
  }
  return { draw, resume };
}
