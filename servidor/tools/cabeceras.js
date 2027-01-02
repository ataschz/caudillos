// What the site tells browsers along with each page: whom to trust and what to
// keep. Cloudflare reads it from public/_headers.
import { createHash } from "node:crypto";

export const HOME = "caudillos.xyz";
/** Cloudflare adds its own counter of visits to each page. */
const COUNTER = "https://static.cloudflareinsights.com";
const COUNTS = "https://cloudflareinsights.com";
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const APART = /\bsrc=|\btype="application\/ld\+json"/;

/** The scripts written inside the pages, by what they say. No other one runs. */
export const inline = (pages) => [
  ...new Set(
    pages.flatMap((page) =>
      [...page.matchAll(SCRIPT)]
        .filter(([, attributes]) => !APART.test(attributes))
        .map(
          ([, , text]) =>
            `'sha256-${createHash("sha256").update(text).digest("base64")}'`
        )
    )
  ),
];

const policy = (pages) =>
  Object.entries({
    "default-src": ["'self'"],
    "script-src": ["'self'", "'wasm-unsafe-eval'", COUNTER, ...inline(pages)],
    // The pages are drawn with styles of their own in each piece.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'", "data:"],
    "media-src": ["'self'", "data:", "blob:"],
    // Some browsers do not take the sockets as part of the same site.
    "connect-src": ["'self'", `wss://${HOME}`, "data:", COUNTS],
    "base-uri": ["'none'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
  })
    .map(([what, from]) => `${what} ${from.join(" ")}`)
    .join("; ");

export const rules = (pages) =>
  [
    [
      "/*",
      {
        "Content-Security-Policy": policy(pages),
        "Permissions-Policy":
          "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
        // The server asks each order which page it comes from, so not less.
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Strict-Transport-Security": "max-age=31536000",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      },
    ],
    // Their names, or the folder of the map, change with what they hold, so
    // nobody downloads them twice.
    ...["/assets/*", "/caudillos/mapa/*"].map((path) => [
      path,
      { "Cache-Control": "public, max-age=31536000, immutable" },
    ]),
  ]
    .map(
      ([path, headers]) =>
        `${path}\n${Object.entries(headers)
          .map(([name, value]) => `  ${name}: ${value}\n`)
          .join("")}`
    )
    .join("");
