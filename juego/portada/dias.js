// Which day of its season a world goes through, as anybody can count it with what
// the public Cartilla says of each one. The Discord bot tells it.
const DAY = 86_400_000;
/** As the calendar of the world says: `long` days at its pace, and `rest` more
 * before the next one. */
export function dayIn({ long, pace, rest, since }, now = Date.now()) {
  const turn = long / pace + rest,
    gone = (now - since) / DAY;
  return gone < 0 ? 0 : (gone % turn) * pace;
}
