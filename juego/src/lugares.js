// What the map tells of a place because of the general revision of 2027: where
// there is a pass, and who closed it. Until that day it says what it always did,
// so whoever shows a place asks here, with whether the day has come.
import { formerStops, stops } from "./caminos.js";

/** Everything with a name on the ways, as it is today. */
export const stopsFor = (isRevised) => (isRevised ? stops : formerStops);

/** The same for whoever looks for a place by its name. */
export const landmarks = (isRevised) =>
  stopsFor(isRevised).map(([x, y, , name]) => ({ x, y, name }));

/** Why nobody can found a town on the land of the nations. */
export const notThere = (rule, [x, y], isRevised) =>
  isRevised && rule(600, x, y)
    ? "Encima de un paso no se puede fundar. Al lado, sí."
    : "Territorio de las naciones indígenas. No se puede fundar.";

/** Whether an outpost has a sign that says that it is closed. `fees` is what it
 * asks from others, and `told` what the world already knows of it. */
export const isBarred = (fees, isRevised, told) =>
  isRevised && Boolean(told || fees?.includes(-1));
