/* Interacoes do site: menu mobile, busca, mini-quiz e pratica rapida.
   Todo conteudo de leitura esta no HTML; aqui so comportamento. */
(function () {
  "use strict";

  function initMenu() {
    var btn = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".main-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Fechar ✕" : "Menu ☰";
      btn.setAttribute("aria-label", open ? "Fechar o menu" : "Abrir o menu");
    });
  }

  function initFilter() {
    document.querySelectorAll("[data-filter]").forEach(function (input) {
      var wrap = document.querySelector(input.getAttribute("data-filter"));
      if (!wrap) return;
      var noResults = wrap.parentElement.querySelector("[data-no-results]");
      function norm(s) {
        return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
          .split(/\s+/).map(function (w) {
            return w.replace(/oes$/, "ao").replace(/s$/, "");
          }).join(" ");
      }
      input.addEventListener("input", function () {
        var q = norm(input.value.trim());
        var visible = 0;
        wrap.querySelectorAll("[data-search]").forEach(function (card) {
          var hay = norm((card.getAttribute("data-search") || "") + " " + card.textContent);
          var show = !q || hay.indexOf(q) !== -1;
          card.hidden = !show;
          if (show) visible++;
        });
        if (noResults) noResults.hidden = visible !== 0;
      });
    });
  }

  function initQuiz() {
    document.querySelectorAll(".quiz").forEach(function (quiz) {
      var opts = quiz.querySelectorAll(".opt");
      var feedback = quiz.querySelector(".quiz-feedback");
      var retry = quiz.querySelector(".quiz-retry");
      function reset() {
        opts.forEach(function (o) {
          o.disabled = false;
          o.classList.remove("correct", "wrong");
        });
        if (feedback) feedback.textContent = "";
      }
      opts.forEach(function (opt) {
        opt.addEventListener("click", function () {
          var isRight = opt.hasAttribute("data-correct");
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.hasAttribute("data-correct")) o.classList.add("correct");
            else if (o === opt) o.classList.add("wrong");
          });
          if (feedback) {
            feedback.textContent = isRight
              ? "Isso aí! " + (quiz.getAttribute("data-right-msg") || "Resposta certa.")
              : "Quase! " + (quiz.getAttribute("data-wrong-msg") || "Reveja o exemplo e tente de novo.");
          }
        });
      });
      if (retry) retry.addEventListener("click", reset);
    });
  }

  function initDrills() {
    if (!window.DRILLS) return;
    document.querySelectorAll("[data-drill]").forEach(function (box) {
      var type = box.getAttribute("data-drill");
      if (!window.DRILLS[type]) return;
      var startBtn = box.querySelector(".drill-start");
      var timerChk = box.querySelector(".drill-timer");
      var play = box.querySelector(".drill-play");
      var qEl = box.querySelector(".drill-q");
      var optsEl = box.querySelector(".drill-opts");
      var fbEl = box.querySelector(".drill-feedback");
      var scoreEl = box.querySelector(".drill-score");
      var nextBtn = box.querySelector(".drill-next");
      if (!startBtn || !play || !qEl || !optsEl) return;

      var round = null;
      function newRound() {
        round = { left: 10, right: 0, seq: 0, best: 0, timer: null, secs: 0, total: 10 };
        if (timerChk && timerChk.checked) {
          round.secs = 60;
        }
        play.hidden = false;
        startBtn.hidden = true;
        if (round.secs > 0) {
          round.timer = setInterval(function () {
            round.secs--;
            scoreEl.textContent = scoreText() + " · tempo: " + round.secs + "s";
            if (round.secs <= 0) endRound();
          }, 1000);
        }
        nextQuestion();
      }
      function scoreText() {
        return "Acertos: " + (round ? round.right : 0) + " · sequência: " + (round ? round.seq : 0);
      }
      function endRound() {
        if (!round) return;
        if (round.timer) clearInterval(round.timer);
        var answered = round.total - round.left;
        qEl.innerHTML = "Fim da rodada! Acertos: <strong>" + round.right + "</strong> em " + answered + " perguntas.";
        optsEl.innerHTML = "";
        if (fbEl) fbEl.innerHTML = "";
        if (nextBtn) nextBtn.hidden = true;
        scoreEl.textContent = "";
        startBtn.hidden = false;
        startBtn.textContent = "Jogar de novo";
        round = null;
      }
      function nextQuestion() {
        if (!round) return;
        if (round.left <= 0) { endRound(); return; }
        var item;
        try { item = window.DRILLS[type](Math.random); } catch (e) { return; }
        qEl.innerHTML = item.promptHTML;
        optsEl.innerHTML = "";
        if (fbEl) fbEl.innerHTML = "";
        if (nextBtn) nextBtn.hidden = true;
        item.options.forEach(function (optHTML, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "drill-opt";
          b.innerHTML = optHTML;
          b.addEventListener("click", function () {
            var right = i === item.correct;
            optsEl.querySelectorAll(".drill-opt").forEach(function (o, j) {
              o.disabled = true;
              if (j === item.correct) o.classList.add("correct");
              else if (o === b) o.classList.add("wrong");
            });
            if (right) { round.right++; round.seq++; round.best = Math.max(round.best, round.seq); }
            else { round.seq = 0; }
            round.left--;
            if (fbEl) fbEl.innerHTML = (right ? "Isso aí! " : "Não foi dessa vez. ") + item.explainHTML;
            scoreEl.textContent = scoreText();
            if (nextBtn) nextBtn.hidden = false;
          });
          optsEl.appendChild(b);
        });
        if (round.secs === 0) scoreEl.textContent = scoreText();
      }
      startBtn.addEventListener("click", newRound);
      if (nextBtn) nextBtn.addEventListener("click", nextQuestion);
    });
  }

  function initPrint() {
    document.querySelectorAll(".print-btn").forEach(function (b) {
      b.addEventListener("click", function () { window.print(); });
    });
    var openedForPrint = [];
    window.addEventListener("beforeprint", function () {
      document.querySelectorAll("details.solution:not([open])").forEach(function (d) {
        d.open = true;
        openedForPrint.push(d);
      });
    });
    window.addEventListener("afterprint", function () {
      openedForPrint.forEach(function (d) { d.open = false; });
      openedForPrint = [];
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initMenu();
    initFilter();
    initQuiz();
    initDrills();
    initPrint();
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
