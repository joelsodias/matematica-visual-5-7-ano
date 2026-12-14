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

const REQUIRED = ["fatos-basicos", "fracao-equivalente", "porcentagem-mental",
  "igualdade-incognita", "coordenadas", "perimetro-area", "probabilidade-equiprovavel", "contagem-arvore",
  "criterio-divisibilidade", "fracao-de-quantidade", "soma-fracoes", "potencia",
  "estimativa-arredondamento", "angulo-transferidor", "probabilidade-fracao"];
for (const t of REQUIRED) {
  if (!M.DRILLS[t]) fail("tipo obrigatorio ausente: " + t);
}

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
    if (type === "igualdade-incognita") {
      const m = q.promptHTML.match(/x ([+−×]) (\d+) = (\d+)/);
      if (m) {
        const a = +m[2], b = +m[3];
        const expected = m[1] === "+" ? b - a : m[1] === "−" ? b + a : b / a;
        if (Number(q.options[q.correct]) !== expected) fail("igualdade-incognita: correta " + q.options[q.correct] + " != " + expected);
      }
    }
    if (type === "coordenadas") {
      const m = q.promptHTML.match(/\((\d+), (\d+)\)/);
      if (m && q.options[q.correct] !== "(" + m[1] + ", " + m[2] + ")") {
        fail("coordenadas: correta " + q.options[q.correct] + " != (" + m[1] + ", " + m[2] + ")");
      }
    }
    if (type === "perimetro-area") {
      const plainQ = q.promptHTML.replace(/<[^>]+>/g, " ");
      const mp = plainQ.match(/perímetro[\s\S]*?(\d+) cm × (\d+) cm/);
      const ma = plainQ.match(/área[\s\S]*?(\d+) cm × (\d+) cm/);
      if (mp) {
        const expected = 2 * (+mp[1] + +mp[2]);
        if (Number(q.options[q.correct]) !== expected) fail("perimetro-area perimetro: " + q.options[q.correct] + " != " + expected);
      } else if (ma) {
        const expected = +ma[1] * +ma[2];
        if (Number(q.options[q.correct]) !== expected) fail("perimetro-area area: " + q.options[q.correct] + " != " + expected);
      } else fail("perimetro-area: prompt nao reconhecido: " + plainQ);
    }
    if (type === "probabilidade-equiprovavel") {
      const m = q.promptHTML.match(/(\d+) vermelha\(s\) e (\d+) azul\(is\)/);
      if (m) {
        const total = +m[1] + +m[2];
        const correctFrac = fracParts(q.options[q.correct]);
        if (!correctFrac || correctFrac[0] * total !== correctFrac[1] * +m[2]) {
          fail("probabilidade-equiprovavel: correta nao equivale a " + m[2] + "/" + total);
        }
        const equivCount = q.options.map(fracParts).filter((p) => p && p[0] * total === p[1] * +m[2]).length;
        if (equivCount !== 1) fail("probabilidade-equiprovavel: " + equivCount + " corretas");
        const vals = q.options.map(fracParts).filter(Boolean).map((p) => reduced(p[0], p[1]).join("/"));
        if (new Set(vals).size !== vals.length) fail("probabilidade-equiprovavel: valores repetidos " + JSON.stringify(q.options));
        if (q.options.map(fracParts).some((p) => p && p[0] > p[1])) fail("probabilidade-equiprovavel: opcao maior que o todo " + JSON.stringify(q.options));
      }
    }
    if (type === "contagem-arvore") {
      const m = q.promptHTML.match(/(\d+) camisetas × (\d+) bermudas/);
      if (m) {
        const expected = +m[1] * +m[2];
        if (Number(q.options[q.correct]) !== expected) fail("contagem-arvore: " + q.options[q.correct] + " != " + expected);
      }
    }
    if (type === "criterio-divisibilidade") {
      const m = q.promptHTML.match(/divisível por (\d+)/);
      if (m) {
        const d = +m[1];
        const hits = q.options.filter((o) => Number(o) % d === 0).length;
        if (hits !== 1) fail("criterio-divisibilidade: " + hits + " divisiveis por " + d + " em " + JSON.stringify(q.options));
        if (Number(q.options[q.correct]) % d !== 0) fail("criterio-divisibilidade: correta nao divisivel");
      }
    }
    if (type === "fracao-de-quantidade") {
      const fr = fracParts(q.promptHTML);
      const m = q.promptHTML.match(/de (\d+)\?/);
      if (fr && m) {
        const expected = (+m[1] / fr[1]) * fr[0];
        if (Number(q.options[q.correct]) !== expected) fail("fracao-de-quantidade: " + q.options[q.correct] + " != " + expected);
      }
    }
    if (type === "soma-fracoes") {
      const parts = q.promptHTML.split("+").map(fracParts).filter(Boolean);
      if (parts.length === 2) {
        const sn = parts[0][0] * parts[1][1] + parts[1][0] * parts[0][1];
        const sd = parts[0][1] * parts[1][1];
        const correctFrac = fracParts(q.options[q.correct]);
        if (!correctFrac || correctFrac[0] * sd !== sn * correctFrac[1]) fail("soma-fracoes: correta nao e a soma");
        const vals = q.options.map(fracParts).filter(Boolean).map((p) => reduced(p[0], p[1]).join("/"));
        if (new Set(vals).size !== vals.length) fail("soma-fracoes: valores repetidos");
      }
    }
    if (type === "potencia") {
      const m = q.promptHTML.match(/(\d+)<sup>(\d+)<\/sup>/);
      if (m) {
        const expected = Math.pow(+m[1], +m[2]);
        if (Number(q.options[q.correct]) !== expected) fail("potencia: " + q.options[q.correct] + " != " + expected);
      }
    }
    if (type === "estimativa-arredondamento") {
      const m = q.promptHTML.match(/de (\d+) para (?:o|a) (unidade|dezena|centena|milhar) mais pr/);
      const scale = { unidade: 1, dezena: 10, centena: 100, milhar: 1000 };
      if (m && scale[m[2]]) {
        const u = scale[m[2]], n = +m[1];
        const expected = Math.round(n / u) * u;
        if (Number(q.options[q.correct]) !== expected) fail("estimativa: " + q.options[q.correct] + " != " + expected + " (n=" + n + ", u=" + u + ")");
      }
    }
    if (type === "angulo-transferidor") {
      const m = q.promptHTML.match(/entre as marcas (\d+)° e (\d+)°, na marca do meio/);
      if (!m) fail("angulo-transferidor: prompt sem marcas do meio");
      if (m) {
        const expected = (Number(m[1]) + Number(m[2])) / 2;
        if (q.options[q.correct] !== expected + " graus") fail("angulo-transferidor: correta " + q.options[q.correct] + " != " + expected);
      }
    }
    if (type === "probabilidade-fracao") {
      const m = q.promptHTML.match(/(\d+) vermelha\(s\) e (\d+) azul\(is\)/);
      if (m) {
        const total = +m[1] + +m[2];
        const eq = q.options.map(fracParts).filter((p) => p && p[0] * total === p[1] * +m[2]).length;
        if (eq !== 1) fail("probabilidade-fracao: " + eq + " corretas");
        const vals = q.options.map(fracParts).filter(Boolean).map((p) => reduced(p[0], p[1]).join("/"));
        if (new Set(vals).size !== vals.length) fail("probabilidade-fracao: valores repetidos");
        if (q.options.map(fracParts).some((p) => p && p[0] > p[1])) fail("probabilidade-fracao: opcao > 1");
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
