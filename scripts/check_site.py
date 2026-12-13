#!/usr/bin/env python3
"""Verifica o site estatico: links/ancoras, molde das paginas de materia,
selos BNCC, regra da ponte e grafia matematica (sem fracao digitada etc.).
Uso: python scripts/check_site.py [raiz]   (raiz = pasta do site; padrao: cwd)
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

FORBIDDEN = [
    (r"\d\s*/\s*\d", "fracao digitada com barra (use .frac empilhada)"),
    (r"\^", "expoente com ^ (use <sup>)"),
    (r"sqrt\s*\(", "raiz como sqrt( (use .sqrt)"),
    (r"\\(frac|times|sqrt)", "LaTeX cru visivel"),
    (r"\*\*", "expoente com ** (use <sup>)"),
    ("□", "simbolo nao imprimivel (use a caixinha .incog com ?)"),
]
MOLD_CLASSES = ["bncc", "formula", "visual", "steps", "boosters", "trap", "treino", "quiz"]


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.ids = set()
        self.classes = set()
        self.quiz_count = 0
        self.text_parts = []
        self._skip = 0
        self._text = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for key in ("href", "src"):
            if a.get(key):
                self.links.append(a[key])
        if a.get("id"):
            self.ids.add(a["id"])
        for cls in (a.get("class") or "").split():
            self.classes.add(cls)
            if cls == "quiz":
                self.quiz_count += 1
        if tag in ("script", "style"):
            self._skip += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if not self._skip:
            self._text.append(data)


def visible_text(html: str) -> str:
    p = PageParser()
    p.feed(html)
    return " ".join(p._text)


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    errors = []
    pages = sorted(root.rglob("*.html"))
    if not pages:
        print(f"FAIL: nenhum .html em {root}")
        return 1
    if not (root / "index.html").exists():
        errors.append("index.html (capa) nao encontrado")

    parsed = {}
    for page in pages:
        html = page.read_text(encoding="utf-8")
        p = PageParser()
        p.feed(html)
        parsed[page] = (html, p)

    for page, (html, p) in parsed.items():
        rel = page.relative_to(root)
        # Grafia matematica no texto visivel
        text = visible_text(html)
        for pat, msg in FORBIDDEN:
            if re.search(pat, text):
                errors.append(f"{rel}: grafia proibida ({msg}): {pat}")
        # Links relativos + ancoras
        for link in p.links:
            if re.match(r"^(https?:|mailto:|tel:|data:)", link):
                continue
            target, _, frag = link.partition("#")
            dest = (page.parent / target).resolve() if target else page
            if target and not dest.exists():
                errors.append(f"{rel}: link quebrado -> {link}")
                continue
            if frag:
                _, dp = parsed.get(dest, (None, None))
                if dp is None:
                    if dest.suffix == ".html" and dest.exists():
                        dp = PageParser(); dp.feed(dest.read_text(encoding="utf-8"))
                    else:
                        continue
                if frag not in dp.ids:
                    errors.append(f"{rel}: ancora inexistente '#{frag}' em {dest.name}")
        # Molde das paginas de materia
        parts = rel.parts
        is_materia = len(parts) == 2 and re.fullmatch(r"[567]-ano", parts[0]) and parts[1] not in ("index.html", "resumao.html")
        if is_materia:
            ano = parts[0][0]
            if parts[1] == "ponte-8ano.html":
                if "ponte" not in p.classes:
                    errors.append(f"{rel}: ponte sem faixa .ponte")
                if re.search(r"EF07MA\d\d", html):
                    errors.append(f"{rel}: ponte nao pode ter selo EF07")
            else:
                for cls in MOLD_CLASSES:
                    if cls not in p.classes:
                        errors.append(f"{rel}: molde sem .{cls}")
                if not re.search(rf"EF0{ano}MA\d\d", html):
                    errors.append(f"{rel}: sem selo BNCC EF0{ano}MAxx")
                n_quiz = p.quiz_count
                n_correct = html.count("data-correct")
                if n_quiz == 0 or n_correct != n_quiz:
                    errors.append(f"{rel}: quiz={n_quiz} data-correct={n_correct} (esperado 1 por quiz)")
                n_sol = len(re.findall(r'class="[^"]*\bsolution\b', html))
                if n_sol < 6:
                    errors.append(f"{rel}: treino com {n_sol} .solution (<6)")
                if "data-drill" not in html:
                    errors.append(f"{rel}: sem bloco de pratica rapida [data-drill]")
                if f'data-ano="{ano}"' not in html:
                    errors.append(f'{rel}: sem metadado data-ano="{ano}"')
                if "data-unidade=" not in html:
                    errors.append(f"{rel}: sem metadado data-unidade")
                for sol in re.findall(r'<details class="solution">(.*?)</details>', html, re.S):
                    if "<ol>" not in sol or sol.count("<li>") < 2:
                        errors.append(f"{rel}: .solution sem <ol> com >=2 passos")
                drills_js = root / "assets" / "js" / "drills.js"
                if drills_js.exists():
                    known = set(re.findall(r'"([a-z0-9-]+)":\s*function', drills_js.read_text(encoding="utf-8")))
                    for tipo in re.findall(r'data-drill="([^"]+)"', html):
                        if tipo not in known:
                            errors.append(f"{rel}: data-drill desconhecido '{tipo}'")
                for chunk in re.split(r'(?=<section class="topic)', html):
                    m = re.match(r'<section class="topic[^"]*" id="([^"]+)"', chunk)
                    if m and m.group(1) not in ("mini-exercicio", "treino", "pratica-rapida"):
                        body = chunk.split("</section>")[0]
                        if "visual" not in body:
                            errors.append(f"{rel}: topico #{m.group(1)} sem .visual")
                        if "trap" not in body:
                            errors.append(f"{rel}: topico #{m.group(1)} sem .trap")

    if errors:
        print(f"FAIL: {len(errors)} problema(s)")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(pages)} pagina(s) verificadas, links/molde/grafia validos")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
