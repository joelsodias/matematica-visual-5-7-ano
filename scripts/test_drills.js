"use strict";
/* Testa os geradores de pratica rapida com rand semeado (deterministico).
   Uso: node scripts/test_drills.js */
const M = require("../assets/js/drills.js");

let seed = 123456789;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}

let failures = 0;
function fail(msg) { failures++; console.log("FAIL:", msg); }

function fracParts(html) {
  const m = html.match(/<span class="num">(\d+)<\/span><span class="den">(\d+)<\/span>/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function reduced(n, d) { const g = gcd(n, d); return [n / g, d / g]; }

for (const type of Object.keys(M.DRILLS)) {
  for (let i = 0; i < 200; i++) {
    const q = M.DRILLS[type](rand);
    if (q.options.length !== 4) fail(type + ": " + q.options.length + " opcoes");
    if (new Set(q.options).size !== 4) fail(type + ": opcoes repetidas " + JSON.stringify(q.options));
    if (!(q.correct >= 0 && q.correct <= 3)) fail(type + ": indice invalido");
    const plain = (q.promptHTML + q.options.join(" ") + q.explainHTML).replace(/<[^>]+>/g, " ");
    if (/\d\s*\/\s*\d|\^|sqrt\(/.test(plain)) fail(type + ": grafia crua em " + plain);

    if (type === "fracao-equivalente") {
      const prompt = fracParts(q.promptHTML.split("equivalente a ")[1] || "");
      const equivalents = q.options.map(fracParts).map((p) => {
        if (!p || !prompt) return false;
        const a = reduced(p[0], p[1]), b = reduced(prompt[0], prompt[1]);
        return a[0] === b[0] && a[1] === b[1];
      }).filter(Boolean).length;
      if (equivalents !== 1) fail("fracao-equivalente: " + equivalents + " equivalentes em " + JSON.stringify(q.options));
    }
    if (type === "fatos-basicos") {
      const m = q.promptHTML.match(/Quanto é (\d+) ([+−×]) (\d+)\?/);
      if (m) {
        const a = +m[1], b = +m[3];
        const expected = m[2] === "+" ? a + b : m[2] === "−" ? a - b : a * b;
        if (Number(q.options[q.correct]) !== expected) fail("fatos-basicos: correta " + q.options[q.correct] + " != " + expected);
        if (q.options.some((o) => Number(o) < 0)) fail("fatos-basicos: distrator negativo " + JSON.stringify(q.options));
      }
    }
    if (type === "porcentagem-mental") {
      const m = q.promptHTML.match(/(\d+)% de (\d+)\?/);
      if (m) {
        const expected = (+m[2] * +m[1]) / 100;
        if (Number(q.options[q.correct]) !== expected) fail("porcentagem-mental: correta " + q.options[q.correct] + " != " + expected);
      }
    }
  }
  console.log("OK tipo", type, "(200 amostras)");
}
console.log(failures ? ("TOTAL FALHAS: " + failures) : "TODOS OS TESTES PASSARAM");
process.exit(failures ? 1 : 0);
