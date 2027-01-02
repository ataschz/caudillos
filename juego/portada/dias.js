// Which day of its season a world goes through, and what the public Cartilla says
// that day. The pages use it in the browser, and the Discord bot to read them.
const DAY = 86_400_000;
/** The day of the season that a world goes through, as its own calendar says:
 * `long` days at its pace, and `rest` more before the next one. */
export function dayIn({ long, pace, rest, since }, now = Date.now()) {
  const turn = long / pace + rest,
    gone = (now - since) / DAY;
  return gone < 0 ? 0 : (gone % turn) * pace;
}
/** Of a list of [day, file], the one for today. */
export const due = (list, day) =>
  list.filter(([from]) => from <= day).at(-1)?.[1];
