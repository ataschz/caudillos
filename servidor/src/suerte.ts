/** What there is of something that is not a whole number: the part that is over
 * is drawn by lot. */
export const drawn = (n: number, luck: () => number = Math.random) => {
  const whole = Math.floor(n + 1e-9);
  return whole + Number(luck() < n - whole);
};
