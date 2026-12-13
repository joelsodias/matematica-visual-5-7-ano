/* Geradores de pratica rapida — funcoes puras (sem DOM), testaveis em Node.
   Contrato: DRILLS[tipo](rand) -> {promptHTML, options[4], correct, explainHTML}
   rand: () => numero em [0,1). Toda saida em grafia matematica (helpers abaixo). */
(function (root) {
  "use strict";

  var NUM_WORDS = ["zero", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"];
  var DEN_WORDS = {
    2: ["meio", "meios"], 3: ["terço", "terços"], 4: ["quarto", "quartos"],
    5: ["quinto", "quintos"], 6: ["sexto", "sextos"], 8: ["oitavo", "oitavos"],
    10: ["décimo", "décimos"], 100: ["centésimo", "centésimos"]
  };

  var MASC_WORDS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"];

  function fracaoLabel(n, d) {
    if (n === 1 && d === 2) return "uma metade";
    var nw = (DEN_WORDS[d] ? (MASC_WORDS[n] || String(n)) : (NUM_WORDS[n] || String(n)));
    var dw = DEN_WORDS[d];
    if (!dw) return nw + " sobre " + d;
    if (n === 1) return nw + " " + dw[0];
    return nw + " " + dw[1];
  }

  function frac(n, d, label) {
    var lab = label || fracaoLabel(n, d);
    return '<span class="frac" role="img" aria-label="' + lab + '">' +
      '<span class="num">' + n + '</span><span class="den">' + d + "</span></span>";
  }

  function pow(base, exp) {
    return String(base) + "<sup>" + exp + "</sup>";
  }

  function sqrtHTML(radicando, indice) {
    var idx = indice ? '<sup class="sqrt-idx">' + indice + "</sup>" : "";
    return '<span class="sqrt">' + idx + "√" + '<span class="rad">' + radicando + "</span></span>";
  }

  function int(rand, min, max) {
    return min + Math.floor(rand() * (max - min + 1));
  }

  function shuffle(rand, arr, correctIdx) {
    var opts = arr.slice();
    var c = correctIdx;
    for (var i = opts.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = opts[i]; opts[i] = opts[j]; opts[j] = t;
      if (c === i) c = j; else if (c === j) c = i;
    }
    return [opts, c];
  }

  function uniqueOptions(rand, correct, makeDistractor) {
    var seen = {}, opts = [String(correct)];
    seen[String(correct)] = true;
    var guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      var v = String(makeDistractor());
      if (!seen[v]) { seen[v] = true; opts.push(v); }
    }
    return shuffle(rand, opts, 0);
  }

  var DRILLS = {
    "fatos-basicos": function (rand) {
      var ops = ["+", "−", "×"];
      var op = ops[int(rand, 0, 2)];
      var a, b, ans;
      if (op === "+") { a = int(rand, 13, 98); b = int(rand, 12, 87); ans = a + b; }
      else if (op === "−") { a = int(rand, 30, 99); b = int(rand, 11, a - 1); ans = a - b; }
      else { a = int(rand, 3, 19); b = int(rand, 3, 12); ans = a * b; }
      var sh = uniqueOptions(rand, ans, function () {
        var v = ans + int(rand, -9, 9);
        if (v < 0 || v === ans) v = ans + int(rand, 1, 9);
        return v;
      });
      var trick = op === "×" && a >= 10
        ? "decomponha: " + a + " = " + Math.floor(a / 10) * 10 + " + " + (a % 10) + ", multiplique cada parte e some"
        : "calcule por partes (dezenas e unidades) e confira a ordem de grandeza";
      return {
        promptHTML: "Quanto é " + a + " " + op + " " + b + "?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> " + trick + ". Resultado: " + ans + "."
      };
    },

    "fracao-equivalente": function (rand) {
      function gcd(a, b) { return b ? gcd(b, a % b) : a; }
      function reduced(nn, dd) { var g = gcd(nn, dd); return [nn / g, dd / g]; }
      var d = int(rand, 4, 9);
      var n = int(rand, 1, d - 1);
      var k = int(rand, 2, 4);
      var correct = frac(n * k, d * k);
      var baseRed = reduced(n, d);
      var distractorStrs = [];
      var seenVal = {};
      var guard = 0;
      while (distractorStrs.length < 3 && guard++ < 500) {
        var dn = n + int(rand, -1, 2);
        var dd = d + int(rand, 1, 3);
        if (dn < 1) dn = n + 2;
        var red = reduced(dn, dd);
        var key = red[0] + "/" + red[1];
        if (red[0] === baseRed[0] && red[1] === baseRed[1]) continue; /* equivalente ao alvo: nao pode ser distrator */
        if (seenVal[key]) continue;
        seenVal[key] = true;
        distractorStrs.push(frac(dn, dd));
      }
      var sh = shuffle(rand, [correct].concat(distractorStrs), 0);
      return {
        promptHTML: "Qual fração é equivalente a " + frac(n, d) + "?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> multiplique numerador e denominador pelo mesmo número (" + k + "): " +
          frac(n, d) + " = " + correct + ". A quantidade não muda, só a escrita."
      };
    },

    "porcentagem-mental": function (rand) {
      var choices = [[10, "10% = " + frac(1, 10), "divida o total por 10"],
                     [25, "25% = " + frac(1, 4), "divida o total por 4"],
                     [50, "50% = " + frac(1, 2), "pegue a metade do total"],
                     [75, "75% = " + frac(3, 4), "pegue um quarto e multiplique por 3"]];
      var c = choices[int(rand, 0, 3)];
      var p = c[0];
      var base = int(rand, 3, 12) * 20;
      if (p === 25 || p === 75) base = int(rand, 4, 12) * 20 + 0;
      var ans = (base * p) / 100;
      var sh = uniqueOptions(rand, ans, function () {
        return ans + int(rand, -6, 6) || ans + 5;
      });
      return {
        promptHTML: "Quanto é " + p + "% de " + base + "?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> associe a porcentagem à fração — " + c[1] + ": " + c[2] + ". Resultado: " + ans + "."
      };
    },

    "igualdade-incognita": function (rand) {
      var ops = ["+", "−", "×"];
      var op = ops[int(rand, 0, 2)];
      var s = int(rand, 3, 15);
      var a = int(rand, 2, 12);
      if (op === "−" && s <= a) s = a + int(rand, 2, 9);
      var rhs = op === "+" ? s + a : op === "−" ? s - a : s * a;
      var sh = uniqueOptions(rand, s, function () {
        var v = s + int(rand, -3, 3);
        if (v < 0 || v === s) v = s + int(rand, 1, 4);
        return v;
      });
      var inv = op === "+" ? "passe o " + a + " para o outro lado subtraindo"
        : op === "−" ? "o que estava subtraindo volta somando: passe " + a + " somando"
          : "divida os dois lados por " + a;
      return {
        promptHTML: "Descubra x: x " + op + " " + a + " = " + rhs,
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> operação inversa — " + inv + ". x = " + s + "."
      };
    },

    "coordenadas": function (rand) {
      var x = int(rand, 1, 5), y = int(rand, 1, 5);
      var seen = {}, opts = ["(" + x + ", " + y + ")"];
      seen[opts[0]] = true;
      var guard = 0;
      while (opts.length < 4 && guard++ < 200) {
        var s = "(" + int(rand, 1, 5) + ", " + int(rand, 1, 5) + ")";
        if (!seen[s]) { seen[s] = true; opts.push(s); }
      }
      var sh = shuffle(rand, opts, 0);
      return {
        promptHTML: "No plano de coordenadas (coluna, linha), qual é o ponto (" + x + ", " + y + ")?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> primeiro anda " + x + " coluna(s) para a direita, depois sobe " + y + " linha(s). O par é (" + x + ", " + y + ")."
      };
    },

    "perimetro-area": function (rand) {
      var a = int(rand, 3, 15), b = int(rand, 3, 12);
      var isPeri = rand() < 0.5;
      var ans = isPeri ? 2 * (a + b) : a * b;
      var cands = isPeri ? [a * b, a + b, 2 * a + b, ans + 4] : [2 * (a + b), a + b, ans + b, ans - a];
      var usable = cands.filter(function (v, i) { return v > 0 && v !== ans && cands.indexOf(v) === i; });
      var opts = [String(ans)];
      for (var i = 0; i < usable.length && opts.length < 4; i++) {
        if (opts.indexOf(String(usable[i])) === -1) opts.push(String(usable[i]));
      }
      var guard = 0;
      while (opts.length < 4 && guard++ < 100) {
        var v = ans + int(rand, 1, 9);
        if (opts.indexOf(String(v)) === -1) opts.push(String(v));
      }
      var sh = shuffle(rand, opts, 0);
      return {
        promptHTML: isPeri
          ? "Qual é o perímetro de um retângulo de " + a + " cm × " + b + " cm?"
          : "Qual é a área de um retângulo de " + a + " cm × " + b + " cm?",
        options: sh[0], correct: sh[1],
        explainHTML: isPeri
          ? "<strong>Acelerador:</strong> perímetro é a volta: some os 4 lados — " + a + " + " + b + " + " + a + " + " + b + " = " + ans + " cm."
          : "<strong>Acelerador:</strong> área é contar quadradinhos em fileiras: " + a + " × " + b + " = " + ans + " cm" + pow("", 2) + "."
      };
    },

    "probabilidade-equiprovavel": function (rand) {
      var red = int(rand, 1, 6), blue = int(rand, 1, 6);
      var total = red + blue;
      var correct = frac(blue, total);
      function gcd2(a, b) { return b ? gcd2(b, a % b) : a; }
      var opts = [correct];
      var seenVal = {};
      seenVal[blue / gcd2(blue, total) + "/" + (total / gcd2(blue, total))] = true;
      var guard = 0;
      while (opts.length < 4 && guard++ < 500) {
        var dd = int(rand, total, total + 3);
        var dn = int(rand, 1, dd); /* probabilidade nunca passa do todo: numerador <= denominador */
        if (dn * total === blue * dd) continue; /* equivalente a correta */
        var g = gcd2(dn, dd);
        var key = (dn / g) + "/" + (dd / g);
        if (seenVal[key]) continue; /* mesmo valor com outra escrita: nao repetir */
        seenVal[key] = true;
        opts.push(frac(dn, dd));
      }
      var sh = shuffle(rand, opts, 0);
      return {
        promptHTML: "Um saco tem " + red + " vermelha(s) e " + blue + " azul(is). Qual é a probabilidade de sair uma bola azul?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> probabilidade = favoráveis ÷ total: " + blue + " azuis em " + total + " bolas → " + correct + "."
      };
    },

    "contagem-arvore": function (rand) {
      var a = int(rand, 2, 5), b = int(rand, 2, 5);
      var ans = a * b;
      var sh = uniqueOptions(rand, ans, function () {
        var cands = [a + b, ans + 1, ans - 1, ans + 2, a * (b + 1)];
        return cands[int(rand, 0, cands.length - 1)];
      });
      return {
        promptHTML: "Monte a árvore: " + a + " camisetas × " + b + " bermudas. Quantos pares camiseta-bermuda dá para montar?",
        options: sh[0], correct: sh[1],
        explainHTML: "<strong>Acelerador:</strong> pelo princípio multiplicativo, cada camiseta combina com todas as bermudas: " + a + " × " + b + " = " + ans + " pares."
      };
    }
  };

  var api = { DRILLS: DRILLS, frac: frac, pow: pow, sqrtHTML: sqrtHTML, fracaoLabel: fracaoLabel };
  root.DRILLS = DRILLS;
  root.MATHHTML = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
