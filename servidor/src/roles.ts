import type { Bindings } from "./cuentas";

export type Role = "owner" | "admin" | "moderator";
export const PANEL = "https://panel.caudillos.xyz";

// Session data and open sockets are hints to the UI only.
export async function roleOf(env: Bindings, id: string): Promise<Role | null> {
  if (id && id === env.DOMINIOS_OWNER_ID) {
    return "owner";
  }
  const role = await env.DOMINIOS_DB.prepare(
    "SELECT role FROM panel_roles WHERE user_id=?"
  )
    .bind(id)
    .first<string>("role");
  return role === "admin" || role === "moderator" ? role : null;
}

export function permissions(role: Role) {
  const manages = role !== "moderator";
  return {
    admin: role === "owner",
    backup: role === "owner",
    manage: manages,
    markNotes: manages,
    moderator: manages,
    permanent: manages,
    statistics: manages,
  };
}
