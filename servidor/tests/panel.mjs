import { origin } from "./site.mjs";

export const panelOrigin = "https://panel.caudillos.xyz";
export const ownerConfig = { DOMINIOS_OWNER_ID: "fixed-owner-id" };

// Give a newly registered fixture the immutable id from the test configuration.
export async function makeOwner(db, name) {
  const id = await db
    .prepare('SELECT id FROM "user" WHERE name=?')
    .bind(name)
    .first("id");
  const refs = [
    "session.userId",
    "account.userId",
    "player.user_id",
    "visit.user_id",
    "origin.user_id",
    "staff.user_id",
    "correo_plazo.user_id",
    "correo.user_id",
  ];
  await db.batch([
    db.prepare("PRAGMA defer_foreign_keys=ON"),
    ...["user.id", ...refs].map((ref) => {
      const [table, key] = ref.split(".");
      return db
        .prepare(`UPDATE "${table}" SET "${key}"=? WHERE "${key}"=?`)
        .bind(ownerConfig.DOMINIOS_OWNER_ID, id);
    }),
  ]);
}

const panel = new Set([
  "sospechas",
  "fallar",
  "pacto",
  "sancionar",
  "enlinea",
  "jugador",
  "jugadores",
  "metricas",
  "apartar",
  "medalla",
  "anuncio",
  "respaldo",
  "denuncias",
  "resolver",
  "recados",
]);
export function endpoint(action, legacy = false) {
  if (!legacy && panel.has(action)) {
    return { url: `${origin}/api/dominios/panel/${action}`, from: panelOrigin };
  }
  return { url: `${origin}/api/dominios/${action}`, from: origin };
}
