// The short answers to what people ask the most, each one on the screen where
// the question comes up. They are folded behind a question, and every number in
// them is asked of the rules. `body` is html.

/** A question that opens its answer. On the board, `key` is what keeps it open
 * when the board is drawn again: the draft remembers it. */
export const ask = (question, body, { key, draft } = {}) =>
  `<details class="tuck ask"${key ? ` data-fold="${key}"` : ""}${key && draft?.[key] ? " open" : ""}><summary>${question}</summary><div>${body}</div></details>`;

/** Lines that begin with what each one is about. */
export const points = (rows) =>
  `<ul>${rows
    .filter(Boolean)
    .map(([name, text]) => `<li><b>${name}.</b> ${text}</li>`)
    .join("")}</ul>`;
