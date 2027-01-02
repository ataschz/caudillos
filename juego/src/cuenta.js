// The buttons on both sides of a number, for whoever plays with a finger: the
// arrows of the field are too small and its keyboard hides half of the board.
// The styles show them only there, and mundo.js moves the number.
export const less = `<button type="button" data-step="-1" aria-label="Uno menos">−</button>`,
  more = `<button type="button" data-step="1" aria-label="Uno más">+</button>`;

/** What a work gives by the hour of a clock. The rules count the hours of the
 * world, and a faster one goes through `pace` of them in each of ours. `meat`
 * is what comes with every hide, for the land that gives hides. */
export const byHour = (fmt, amount, pace, meat) =>
  meat === undefined
    ? `${fmt(amount * pace)} por hora`
    : `${fmt(amount * pace)} cueros y ${fmt(amount * pace * meat)} de carne por hora`;
