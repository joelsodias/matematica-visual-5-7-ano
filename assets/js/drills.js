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
    }
  };

  var api = { DRILLS: DRILLS, frac: frac, pow: pow, sqrtHTML: sqrtHTML, fracaoLabel: fracaoLabel };
  root.DRILLS = DRILLS;
  root.MATHHTML = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
