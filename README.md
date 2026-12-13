# Matemática Visual — 5º, 6º e 7º ano

Revisão visual de Matemática alinhada à BNCC (MEC): fórmula em grafia matemática com
desenho, exemplo passo a passo com o porquê de cada etapa, aceleradores (técnicas para
resolver mais fácil), pegadinha, treino em níveis (mecânica, associação, problema,
desafio) com resolução completa, prática rápida com números gerados e Resumão imprimível
por ano.

Publicado no GitHub Pages a partir da branch `main` (raiz do repositório):
**https://joelsodias.github.io/matematica-visual-5-7-ano/**

Página de status das entregas (para os pais): `status.html` na raiz, atualizada a cada
etapa publicada.

## Rodar local

Sem build e sem dependências — qualquer servidor estático serve:

```powershell
python -m http.server 8000
# abrir http://localhost:8000
```

## Verificar

```powershell
python scripts/check_site.py   # links e âncoras, molde das páginas, selos BNCC, grafia
```

Tipos de prática rápida (`assets/js/drills.js`) são testados em Node com `rand` semeado.

## Estrutura

- `index.html` — capa (escolha do ano + busca)
- `status.html` — andamento publicado a cada entrega
- `5-ano/`, `6-ano/`, `7-ano/` — índice do ano, `resumao.html` e uma página por matéria
- `assets/css/style.css` — sistema visual único (caderno pautado, moldes e grafia)
- `assets/js/main.js` — menu, busca, mini-quiz e prática rápida
- `assets/js/drills.js` — geradores de exercícios (funções puras)
- `scripts/check_site.py` — verificador do site

## Publicar

Push na `main` publica no GitHub Pages automaticamente (Settings → Pages → branch `main`, pasta `/`).
Cada entrega mantém a página `status.html` atualizada no mesmo commit.

Referências de consulta (conteúdo reescrito, sem reprodução): Cabral & Nunes,
*Matemática Básica Explicada Passo a Passo*; Lourenço & Silva, *Matemática Elementar*
(Feevale); *Matemática — Livro do Estudante do Ensino Fundamental* (ENCCEJA/MEC).
