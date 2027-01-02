import type { D1Database } from "@cloudflare/workers-types";
import type { BetterAuthOptions } from "better-auth";
import { note } from "./correo";

// Signing in with Google. It is asked who the person is, a number that means
// nothing elsewhere, and their address, which every account needs: correo.ts.
// Neither the name nor the picture.
interface Keys {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}
interface Bindings extends Keys {
  DOMINIOS_DB: D1Database;
}
interface Profile {
  email?: string;
  email_verified?: boolean;
  sub: string;
}
export const hasGoogle = (env: Keys) =>
  Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

// The game never acts in the name of anybody, so it forgets the permits.
const forget = <T extends object>(account: T) =>
  Promise.resolve({
    data: { ...account, accessToken: null, idToken: null, refreshToken: null },
  });

export function googleOptions(env: Bindings) {
  return {
    account: {
      accountLinking: {
        // Only by hand, from an open session.
        allowDifferentEmails: true,
        disableImplicitLinking: true,
        trustedProviders: ["google"],
      },
      updateAccountOnSignIn: false,
    },
    databaseHooks: {
      account: { create: { before: forget }, update: { before: forget } },
    },
    socialProviders: hasGoogle(env)
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID as string,
            clientSecret: env.GOOGLE_CLIENT_SECRET as string,
            disableDefaultScope: true,
            includeGrantedScopes: false,
            // Better Auth requires an email identifier. This is not one: theirs
            // waits apart until the account takes it.
            mapProfileToUser: async ({
              email,
              email_verified: verified,
              sub,
            }: Profile) => {
              // They still get in, and are asked for it there.
              await note(env.DOMINIOS_DB, sub, email, verified).catch(
                () => undefined
              );
              return {
                email: `${sub}@google.invalid`,
                emailVerified: false,
                name: "",
              };
            },
            prompt: "select_account" as const,
            scope: ["openid", "email"],
          },
        }
      : {},
  } satisfies BetterAuthOptions;
}

/** Gives a name to who has just arrived. False if somebody has it. */
export async function christen(db: D1Database, id: string, name: string) {
  try {
    await db.batch([
      db
        .prepare(
          'UPDATE "user" SET name=?1, username=?2, "displayUsername"=?1 WHERE id=?3 AND username IS NULL'
        )
        .bind(name, name.toLowerCase(), id),
      db
        .prepare(
          "INSERT INTO player (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING"
        )
        .bind(id),
    ]);
    return true;
  } catch (cause) {
    if (String(cause).includes("UNIQUE")) {
      return false;
    }
    throw cause;
  }
}

/** Hands the Google of a newcomer to the account they already had. False if
 * that account has another. */
export async function join(db: D1Database, newcomer: string, owner: string) {
  const [moved] = await db.batch([
    db
      .prepare(
        `UPDATE account SET "userId"=?1 WHERE "userId"=?2 AND "providerId"='google'
         AND NOT EXISTS (SELECT 1 FROM account WHERE "userId"=?1 AND "providerId"='google')`
      )
      .bind(owner, newcomer),
    // Leaves with its sessions, but only if nothing is still in its name.
    db
      .prepare(
        `DELETE FROM "user" WHERE id=?1 AND username IS NULL
         AND NOT EXISTS (SELECT 1 FROM account WHERE "userId"=?1)`
      )
      .bind(newcomer),
  ]);
  return moved.meta.changes > 0;
}

/** Forgets who arrived from Google and never chose a name. */
export async function sweep(db: D1Database) {
  const now = Date.now();
  const at = (time: number) => new Date(time).toISOString();
  await db.batch([
    db
      .prepare('DELETE FROM "user" WHERE username IS NULL AND "createdAt"<?')
      .bind(at(now - 86_400_000)),
    db.prepare('DELETE FROM verification WHERE "expiresAt"<?').bind(at(now)),
  ]);
}
