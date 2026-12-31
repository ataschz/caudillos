import { test } from "node:test";
import assert from "node:assert/strict";
import { author, pieces, said } from "../src/dicho.js";

const html = (text, extra) => said({ text, ...extra }, "Ana");
const urls = (text) => pieces(text).flatMap(([s, link]) => (link ? [s] : []));
const link = (escaped, n = 0) =>
  `<a href="${escaped}" target="_blank" rel="noopener noreferrer nofollow" data-link="${n}">${escaped}</a>`;

test("La charla muestra el caudillo y la cuenta entre paréntesis", () => {
  assert.equal(
    author({ name: "pa pu", user: "valenturion" }),
    "pa pu (valenturion)",
  );
  assert.equal(
    author({ name: " <Paz> ", user: "a&b" }),
    "&lt;Paz&gt; (a&amp;b)",
  );
});

test("Sin nombre de caudillo se muestra solo la cuenta", () => {
  for (const name of ["", "   ", undefined])
    assert.equal(author({ name, user: "valenturion" }), "valenturion");
});

test("Las direcciones http y https se abren en otra pestaña", () => {
  assert.equal(
    html("Entren a https://discord.gg/zUc9gszRb hoy"),
    `Entren a ${link("https://discord.gg/zUc9gszRb")} hoy`,
  );
  assert.equal(
    html("http://a.com y HTTPS://b.com"),
    `${link("http://a.com")} y ${link("HTTPS://b.com", 1)}`,
  );
});

test("Los parámetros se escapan una sola vez", () => {
  assert.equal(
    html("https://a.com/?x=1&y=2&amp;z=3#fin"),
    link("https://a.com/?x=1&amp;y=2&amp;amp;z=3#fin"),
  );
});

test("La puntuación de la oración queda afuera", () => {
  for (const [text, url] of [
    ["Mirá https://a.com/b.", "https://a.com/b"],
    ["¿Viste https://a.com/b?!", "https://a.com/b"],
    ["(https://a.com/b)", "https://a.com/b"],
    ["(está en https://a.com/b).", "https://a.com/b"],
    ["https://a.com/b, y después", "https://a.com/b"],
    ["'https://a.com/b'", "https://a.com/b"],
    ["«https://a.com/b»", "https://a.com/b"],
    ["https://a.com/b...", "https://a.com/b"],
    ["https://es.wikipedia.org/wiki/Rosas_(1835)", undefined],
    ["https://a.com/O'Higgins", undefined],
    ["https://a.com/?b=1&c=", undefined],
    ["https://a.com/", undefined],
  ])
    assert.deepEqual(urls(text), [url ?? text], text);
});

test("Ningún otro esquema es un enlace", () => {
  for (const text of [
    "javascript:alert(1)",
    "JaVaScRiPt://a.com/%0Aalert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "ftp://a.com",
    "mailto:a@a.com",
    "blob:abc",
    "//a.com",
    "www.a.com",
    "xhttps://a.com",
    "https:a.com",
    "https://",
    "https://...",
    "http://[",
    "https://a.com:99999",
  ])
    assert.ok(!html(text).includes("<a"), text);
});

test("El HTML de un mensaje es texto, también pegado a una dirección", () => {
  assert.equal(
    html("<img src=x onerror=alert(1)>"),
    "&lt;img src=x onerror=alert(1)&gt;",
  );
  assert.equal(
    html(`https://a.com/"onmouseover="alert(1)`),
    `${link("https://a.com/")}&quot;onmouseover=&quot;alert(1)`,
  );
  assert.equal(
    html("https://a.com/'onclick='alert(1)"),
    link("https://a.com/&#39;onclick=&#39;alert(1)"),
  );
  assert.equal(
    html("https://a.com/<script>alert(1)</script>"),
    `${link("https://a.com/")}&lt;script&gt;alert(1)&lt;/script&gt;`,
  );
  assert.equal(
    html('<a href="https://a.com">x</a>'),
    `&lt;a href=&quot;${link("https://a.com")}&quot;&gt;x&lt;/a&gt;`,
  );
  assert.equal(
    html("https://a.com/&quot;onclick=1"),
    link("https://a.com/&amp;quot;onclick=1"),
  );
});

test("Nada disfraza una dirección ni pierde texto", () => {
  assert.deepEqual(urls("https://a.com/\u202egpj.exe"), ["https://a.com/"]);
  for (const text of [
    "",
    "Hola",
    "a https://a.com, b (http://b.com/?a=1&b=2). https:// fin",
    "https://a.com/))))....",
  ])
    assert.equal(
      pieces(text)
        .map(([s]) => s)
        .join(""),
      text,
    );
});

test("Las menciones se siguen marcando, menos dentro de una dirección", () => {
  const names = ["Ana", "Benicio"];
  assert.equal(
    html("@Ana mirá https://a.com/@Benicio con @benicio", { names }),
    `<mark class="me">@Ana</mark> mirá ${link("https://a.com/@Benicio")} con <mark>@benicio</mark>`,
  );
  assert.equal(
    html("@todos https://a.com/@todos", { all: true, called: true }),
    `<mark class="me">@todos</mark> ${link("https://a.com/@todos")}`,
  );
});

test("Dentro de un botón no hay enlaces", () => {
  assert.equal(
    said({ text: "@Ana https://a.com/?a&b", names: ["Ana"] }, "Ana", false),
    '<mark class="me">@Ana</mark> https://a.com/?a&amp;b',
  );
});
