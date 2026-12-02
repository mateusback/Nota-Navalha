# Falha — Game Journal

Diário de jogos minimalista com a identidade visual da Falha: **Nota Navalha**, **Promessas** e **Biblioteca**.
Site 100% estático (GitHub Pages). Todos os dados ficam no `localStorage` do navegador.

## Rodando

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes unitários (vitest)
npm run build      # typecheck + build em dist/
```

### Busca automática de jogos (RAWG)

A busca usa a API gratuita da [RAWG](https://rawg.io/apidocs) (o IGDB exige um secret de servidor e bloqueia CORS, inviável num site estático).

- **Pela interface:** Ajustes → *Chave da API RAWG* (salva no navegador).
- **No build:** `VITE_RAWG_API_KEY` em `.env` (veja `.env.example`) ou o secret `RAWG_API_KEY` no GitHub.

Sem chave, ainda dá para adicionar jogos pelo nome.

## Deploy no GitHub Pages

1. Suba o projeto para um repositório no GitHub (branch `main`).
2. *Settings → Pages → Source*: **GitHub Actions**.
3. (Opcional) *Settings → Secrets → Actions*: crie `RAWG_API_KEY`.

Cada push na `main` roda testes, build e publica (`.github/workflows/deploy.yml`).
O app usa `HashRouter` e `base: './'`, então funciona em qualquer caminho (`usuario.github.io/repo/`) sem configuração extra.

## Atalhos

| Tecla | Ação |
| --- | --- |
| `Ctrl/⌘ + K` | Buscar na biblioteca / navegar |
| `N` | Adicionar jogo |
| `1`–`5` | Home, Nota Navalha, Promessas, Biblioteca, Sobre |
| `?` | Lista de atalhos |
| Setas | Move o jogo focado na Nota Navalha (Shift = ajuste fino) |
| `Del` | Tira o jogo focado do gráfico |

## Arquitetura

```
src/
  components/   UI por domínio (ui/ = design system, navalha/, game/, promises/…)
  pages/        Uma página por rota, só composição
  hooks/        Lógica reutilizável (busca, DnD, zoom, filtros na URL, atalhos, backup…)
  services/     Fronteiras externas: storage, API de jogos, backup, imagem para compartilhar
  store/        Zustand: journal (persistido), settings (persistido), ui (efêmero)
  lib/          Funções puras e testadas (nota, filtros, estatísticas, formatação)
  types/        Modelo de domínio
  data/         Constantes: status, membros, navegação, atalhos
  styles/       Tokens do tema (Tailwind v4 @theme) e tipografia das reviews
```

**Decisões principais**

- **Nota Navalha derivada da posição.** Cada jogo guarda só `position {x, y}` (0–1). A nota (`A9`) é sempre calculada por `lib/grade.ts`, então nunca há duas fontes de verdade.
- **Trocar localStorage por Supabase:** implemente a interface `KeyValueStorage` (`services/storage/types.ts`) e exporte-a em `services/storage/index.ts`. Stores e componentes não mudam.
- **Outra API de jogos** (ex.: IGDB via proxy): implemente `GameProvider` (`services/games/types.ts`).
- **Tema:** todas as cores, fontes, raios e sombras são tokens em `src/styles/index.css` (`@theme`).
- **Membros das promessas:** `src/data/members.ts` + imagem em `src/assets/members/`.
- **HowLongToBeat** não tem API pública/CORS: o tempo estimado vem do `playtime` da RAWG, é editável, e há link direto para o HLTB.

Imagens de referência da identidade visual: `docs/reference/`.
