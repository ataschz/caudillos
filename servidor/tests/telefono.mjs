import assert from "node:assert/strict";
import {
  createDecipheriv,
  createECDH,
  hkdfSync,
  randomBytes,
} from "node:crypto";

// A phone for the tests: it gets a notice as a browser does, and opens it.

const b64 = (bytes) => Buffer.from(bytes).toString("base64url");

/** What the browser of a phone does with a notice. */
export function phone(n, host = "fcm.googleapis.com") {
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  const auth = randomBytes(16);
  const own = pair.getPublicKey();
  const read = (sealed) => {
    const salt = sealed.subarray(0, 16);
    const theirs = sealed.subarray(21, 21 + sealed[20]);
    const body = sealed.subarray(21 + sealed[20]);
    const derive = (key, seed, info, size) =>
      Buffer.from(hkdfSync("sha256", key, seed, info, size));
    const secret = derive(
      pair.computeSecret(theirs),
      auth,
      Buffer.concat([Buffer.from("WebPush: info\0"), own, theirs]),
      32
    );
    const lock = createDecipheriv(
      "aes-128-gcm",
      derive(secret, salt, "Content-Encoding: aes128gcm\0", 16),
      derive(secret, salt, "Content-Encoding: nonce\0", 12)
    );
    lock.setAuthTag(body.subarray(-16));
    const text = Buffer.concat([
      lock.update(body.subarray(0, -16)),
      lock.final(),
    ]);
    assert.equal(text.at(-1), 2);
    return JSON.parse(text.subarray(0, -1));
  };
  const endpoint = `https://${host}/fcm/send/${n}`;
  return { device: { auth: b64(auth), endpoint, p256dh: b64(own) }, read };
}

/** Somebody turns on the notices of a phone, in the database of the accounts. */
export async function listens(db, id, { device }) {
  await db
    .prepare(
      `INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt") VALUES (?1,?1,?1,0,0,0)`
    )
    .bind(id)
    .run();
  await db
    .prepare("INSERT INTO aviso VALUES (?,?,?,?,1,1,1,0)")
    .bind(device.endpoint, id, device.p256dh, device.auth)
    .run();
}
