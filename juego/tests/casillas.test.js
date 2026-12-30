import assert from "node:assert/strict";
import test from "node:test";
import { boxes, listing } from "../src/casillas.js";

/** As much of a page as the board needs: a tree, attributes and events. */
class Node {
  constructor(name, set = {}, children = []) {
    this.nodeName = name.toUpperCase();
    this.set = new Map(Object.entries(set));
    this.childNodes = [];
    this.parentNode = null;
    this.heard = [];
    this.written = null;
    this.append(...children);
  }
  get attributes() {
    return [...this.set].map(([name, value]) => ({ name, value }));
  }
  hasAttribute = (name) => this.set.has(name);
  getAttribute = (name) => this.set.get(name) ?? null;
  setAttribute = (name, value) => this.set.set(name, value);
  removeAttribute = (name) => this.set.delete(name);
  get name() {
    return this.set.get("name");
  }
  get type() {
    return this.set.get("type");
  }
  // Once something is written, what it began with does not count.
  get value() {
    return this.written ?? this.set.get("value") ?? "";
  }
  set value(text) {
    this.written = text;
  }
  get inputMode() {
    return this.set.get("inputmode") ?? "";
  }
  set inputMode(mode) {
    this.set.set("inputmode", mode);
  }
  select() {
    this.marked = true;
  }
  /** What a browser does: it moves the focus, and tells both. */
  focus() {
    const { activeElement: from } = globalThis.document;
    if (from === this) return;
    globalThis.document.activeElement = null;
    if (from) this.top.tell("focusout", from);
    globalThis.document.activeElement = this;
    this.top.tell("focusin", this);
  }
  get top() {
    return this.parentNode?.top ?? this;
  }
  remove() {
    const all = this.parentNode?.childNodes;
    all?.splice(all.indexOf(this), 1);
    this.parentNode = null;
  }
  put(at, nodes) {
    for (const n of nodes) n.remove();
    this.childNodes.splice(at, 0, ...nodes);
    for (const n of nodes) n.parentNode = this;
  }
  append(...nodes) {
    this.put(this.childNodes.length, nodes);
  }
  before(...nodes) {
    this.parentNode.put(this.parentNode.childNodes.indexOf(this), nodes);
  }
  after(...nodes) {
    this.parentNode.put(this.parentNode.childNodes.indexOf(this) + 1, nodes);
  }
  replaceChildren(page) {
    for (const n of [...this.childNodes]) n.remove();
    this.append(...page.childNodes);
  }
  get all() {
    return this.childNodes.flatMap((n) => [n, ...n.all]);
  }
  contains = (n) => n === this || this.all.includes(n);
  querySelector(what) {
    const [, kind, name] = /^(\w+)\[name="(.+)"\]$/.exec(what);
    return (
      this.all.find(
        (n) => n.nodeName === kind.toUpperCase() && n.name === name,
      ) ?? null
    );
  }
  querySelectorAll = () => this.all.filter((n) => n.type === "number");
  addEventListener(kind, tell) {
    this.heard.push([kind, tell]);
  }
  tell(kind, target, more = {}) {
    const e = { target, stopped: false, ...more };
    e.preventDefault = () => (e.stopped = true);
    for (const [k, tell] of this.heard) if (k === kind) tell(e);
    return !e.stopped;
  }
}
const node = (...a) => new Node(...a);

/** The form of a mangrullo, with somebody who writes in it. */
function scene(t) {
  let draft = { food: 680, name: "Sauce" };
  const board = node("section");
  let drawn = 0;
  // A template would read the text: here the board is already a tree.
  const tree = () =>
    node("page", {}, [
      node("button"),
      node("div", {}, [
        node("form", {}, [
          node("p", { said: ++drawn }),
          node("label", {}, [
            node("input", { type: "text", name: "name", value: draft.name }),
          ]),
          node("label", {}, [
            node("i"),
            node("input", {
              type: "number",
              name: "food",
              max: String(900 + drawn),
              value: String(Math.min(draft.food, 900)),
            }),
            node("small", { said: drawn }),
          ]),
          node("button"),
        ]),
      ]),
    ]);
  const { document } = globalThis;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => (globalThis.document = document));
  globalThis.document = {
    activeElement: null,
    createElement: () => ({
      set innerHTML(page) {
        this.content = page;
      },
    }),
  };
  const { draw, resume } = boxes(board, {
    render: tree,
    about: () => draft,
  });
  draw();
  const get = (name) => board.querySelector(`input[name="${name}"]`);
  return {
    board,
    draw,
    get,
    resume,
    /** A click or a tap: the browser leaves the cursor where it falls, after
     * giving the focus and also once the click was heard. */
    touch(name) {
      const box = get(name);
      board.tell("pointerdown", box);
      box.focus();
      board.tell("click", box);
      box.marked = false;
      t.mock.timers.runAll();
      return box;
    },
    enter(name) {
      const box = (globalThis.document.activeElement = get(name));
      board.tell("focusin", box);
      return box;
    },
    leave() {
      const box = globalThis.document.activeElement;
      globalThis.document.activeElement = null;
      board.tell("focusout", box);
    },
    /** What the browser does with a key, and then the board. */
    write(text) {
      const box = globalThis.document.activeElement;
      box.value = text;
      board.tell("input", box);
      draft[box.name] =
        box.type === "number" ? Math.max(0, Math.floor(text) || 0) : text;
      draw();
    },
    another: (next) => (draft = next),
  };
}

test("Whoever enters an amount finds it marked, and a second touch does not", (t) => {
  const { board, get, leave, touch, write } = scene(t);
  const food = touch("food");
  assert.ok(food.marked);
  assert.equal(food.value, "680");
  // The second one is to correct a digit.
  assert.ok(!touch("food").marked);
  // Leaving without writing keeps it, and coming back is entering again.
  leave();
  assert.equal(get("food").value, "680");
  assert.ok(touch("food").marked);
  write("50");
  leave();
  assert.equal(get("food").value, "50");
  // With the keyboard, and then a touch to correct.
  food.marked = false;
  food.focus();
  assert.ok(food.marked);
  assert.ok(!touch("food").marked);
  // Names are not amounts, and from one of them it is entering.
  assert.ok(!touch("name").marked);
  assert.ok(touch("food").marked);
  // A label is touched beside its box, which only hears of the click.
  leave();
  board.tell("pointerdown", food.parentNode);
  food.focus();
  food.marked = false;
  board.tell("click", food);
  t.mock.timers.runAll();
  assert.ok(food.marked);
});

test("Nothing is marked again if the board changes or the window is back", (t) => {
  const { board, draw, get, resume, touch, write } = scene(t);
  const food = touch("food");
  food.marked = false;
  draw();
  write("12");
  draw();
  assert.equal(get("food"), food);
  assert.ok(!food.marked);
  // Another window came in front: the page keeps which box it was.
  board.tell("focusout", food);
  board.tell("focusin", food);
  assert.ok(!food.marked);
  // The board could not keep the box, and gives the focus to the new one.
  globalThis.document.activeElement = null;
  draw();
  const other = get("food");
  assert.notEqual(other, food);
  resume(other);
  assert.equal(globalThis.document.activeElement, other);
  assert.ok(!other.marked);
  // From then on it is like any other.
  get("name").focus();
  assert.ok(touch("food").marked);
});

test("The box being written in stays while the board changes around it", (t) => {
  const { board, draw, enter, get, write } = scene(t);
  const box = enter("food");
  for (const text of ["68", "", "1", "12", "123"]) {
    write(text);
    assert.equal(get("food"), box, `Another box after ${text}`);
    assert.equal(box.value, text);
  }
  // Something happened in the world.
  draw();
  assert.equal(get("food"), box);
  assert.equal(box.value, "123");
  // Everything else is new and in its order, also what the box allows.
  const form = box.parentNode.parentNode;
  const { said } = Object.fromEntries(form.childNodes[0].set);
  assert.equal(box.getAttribute("max"), String(900 + said));
  assert.deepEqual(
    form.childNodes.map((n) => n.nodeName),
    ["P", "LABEL", "LABEL", "BUTTON"],
  );
  assert.deepEqual(
    box.parentNode.childNodes.map((n) => n.nodeName),
    ["I", "INPUT", "SMALL"],
  );
  assert.equal(box.parentNode.childNodes[2].getAttribute("said"), said);
  assert.equal(board.childNodes.length, 2);
});

test("Nothing or too much can be written, and on leaving it says what counts", (t) => {
  const { enter, get, leave, write } = scene(t);
  enter("food");
  write("99999");
  assert.equal(get("food").value, "99999");
  leave();
  assert.equal(get("food").value, "900");
  enter("food");
  write("");
  assert.equal(get("food").value, "");
  leave();
  assert.equal(get("food").value, "0");
  // A zero is not in the way of the first digit.
  assert.equal(enter("food").value, "");
  leave();
  assert.equal(get("food").value, "0");
});

test("Numbers take no points or commas, and names take them", (t) => {
  const { board, enter, get } = scene(t);
  const key = (box, data) =>
    board.tell("beforeinput", box, { data, inputType: "insertText" });
  const food = enter("food");
  for (const data of [".", ",", "-", "e"]) assert.equal(key(food, data), false);
  assert.equal(key(food, "5"), true);
  assert.equal(key(get("name"), "."), true);
  assert.equal(food.getAttribute("inputmode"), "numeric");
});

test("What was written for one place is not left in another", (t) => {
  const { another, draw, enter, get, write } = scene(t);
  enter("food");
  write("123");
  enter("name");
  write("San");
  another({ food: 50, name: "" });
  draw();
  assert.equal(get("name").value, "");
  assert.equal(get("food").value, "50");
});
test("The list of towns is not filled again when nothing changed", () => {
  // Filled again while open, some browsers stay at the town they were in.
  const wrote = [];
  const select = {
    set innerHTML(html) {
      wrote.push(html);
    },
    set value(id) {
      wrote.push(id);
    },
  };
  listing(select, "<a>", 1);
  listing(select, "<a>", 1);
  assert.deepEqual(wrote.splice(0), ["<a>", 1]);
  // From the map only which one changes, and with a new town, all of it.
  listing(select, "<a>", 2);
  assert.deepEqual(wrote.splice(0), [2]);
  listing(select, "<a><b>", 2);
  assert.deepEqual(wrote, ["<a><b>", 2]);
});
test("An open list stays while the board changes around it", (t) => {
  const { document } = globalThis;
  t.after(() => (globalThis.document = document));
  let goods = "<option>1</option>",
    chosen = "";
  const list = () => {
    const made = node("select", { type: "select-one", name: "give" });
    made.filled = 0;
    made.inside = `${goods}<option value="2"${chosen && ' selected=""'}>2</option>`;
    made.value = chosen;
    Object.defineProperty(made, "innerHTML", {
      get: () => made.inside,
      set(html) {
        made.inside = html;
        made.filled += 1;
      },
    });
    return made;
  };
  globalThis.document = {
    activeElement: null,
    createElement: () => ({
      set innerHTML(page) {
        this.content = page;
      },
    }),
  };
  const board = node("section"),
    get = () => board.all.find((n) => n.name === "give"),
    render = () => node("page", {}, [node("form", {}, [list(), node("p")])]);
  const { draw } = boxes(board, { render, about: () => board });
  draw();
  const open = (globalThis.document.activeElement = get());
  draw();
  assert.equal(get(), open);
  // Choosing something does not fill it again either.
  chosen = open.value = "2";
  draw();
  assert.deepEqual([get(), open.value, open.filled], [open, "2", 0]);
  goods = "";
  draw();
  assert.deepEqual([get(), open.filled], [open, 1]);
  globalThis.document.activeElement = null;
  draw();
  assert.notEqual(get(), open);
});
