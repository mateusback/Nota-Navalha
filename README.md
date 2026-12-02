# Falha — Game Journal

Diário de jogos minimalista com a identidade visual da Falha: **Nota Navalha**, **Promessas** e **Biblioteca**.
Site 100% estático (GitHub Pages). Duas formas de guardar os dados:

- **Público (Supabase):** todo mundo vê os mesmos jogos, notas e reviews. Os três apresentadores
  arrastam as próprias fotos no gráfico de cada jogo (só com a senha de edição) e qualquer visitante
  deixa um voto, como no gráfico da live: `?` marca a nota mais votada e `%` mostra o mapa de calor.
- **Local:** sem configurar nada, tudo fica no `localStorage` deste navegador.

## Rodando no seu computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install          # só na primeira vez
npm run dev          # abre em http://localhost:5173
```

O `npm run dev` roda em **modo de teste**: tudo fica só no seu navegador e o site público
não é tocado. Para ter o que mexer, vá em **Ajustes → Dados de exemplo → Carregar exemplo**
(jogos com notas, votos e as promessas de cada um). No modo de teste não há senha: dá para
arrastar as fotos, mudar status e adicionar jogos à vontade.

| Comando | Para quê |
| --- | --- |
| `npm run dev` | Site local em modo de teste (dados só no navegador) |
| `npm run dev:celular` | Igual, mas acessível pelo celular na mesma rede Wi-Fi (o endereço aparece no terminal) |
| `npm run dev:online` | Site local ligado ao Supabase de verdade (precisa do `.env`; mudanças vão para o site público) |
| `npm test` | Testes unitários (nota, filtros, estatísticas) |
| `npm run test:e2e` | Testes no navegador: arrastar as fotos, votar, teclado, promessas, no computador e no celular |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |

Os testes no navegador usam o Edge instalado no Windows. Para usar o Chrome:
`PW_CHANNEL=chrome npm run test:e2e`. O relatório fica em `playwright-report/`
(`npx playwright show-report`).

### Busca automática de jogos (RAWG)

A busca usa a API gratuita da [RAWG](https://rawg.io/apidocs) (o IGDB exige um secret de servidor e bloqueia CORS, inviável num site estático).

- **Pela interface:** Ajustes → *Chave da API RAWG* (salva no navegador).
- **No build:** `VITE_RAWG_API_KEY` em `.env` só para uso local. **Não** crie o secret no GitHub: num site estático a chave ficaria visível para qualquer visitante.

Sem chave, ainda dá para adicionar jogos pelo nome.

## Dados públicos (Supabase)

Não precisa de backend próprio. A *anon key* do Supabase é pública por design: ela só deixa
**ler** (políticas RLS). Toda escrita passa por funções no banco que conferem a senha de edição
(guardada com hash bcrypt num schema privado). Os votos são anônimos, um por navegador e jogo, e
só a soma por casa é exposta.

1. Crie um projeto grátis em [supabase.com](https://supabase.com).
2. *SQL Editor*: cole e rode `supabase/schema.sql`.
3. Ainda no SQL Editor, defina a senha de edição (troque o texto):
   ```sql
   insert into private.settings (id, edit_password_hash)
   values (true, extensions.crypt('SUA-SENHA-AQUI', extensions.gen_salt('bf')))
   on conflict (id) do update set edit_password_hash = excluded.edit_password_hash;
   ```
4. *Project Settings → API*: copie a **Project URL** e a **anon public key**.
5. No GitHub: *Settings → Secrets and variables → Actions → Variables*, crie
   `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Rode o deploy de novo (ou faça um push).
   Para testar localmente, ponha as mesmas em `.env` como `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

No site, o cadeado no topo abre o **modo edição**. A senha fica salva só naquele navegador.
Para levar dados que já estavam no navegador: exporte o JSON em Ajustes antes e importe depois de entrar no modo edição.

### Bolão do The Game Awards

A página **Bolão** guarda os palpites num lugar próprio do Supabase. Num projeto que já existia,
rode uma vez `supabase/bolao.sql` no SQL Editor (já está incluído no `schema.sql` completo).

Os indicados de cada ano ficam em `src/data/awards.ts`. Quando sair a lista do ano (novembro),
copie o bloco do ano anterior e troque as categorias e os indicados. Ids iguais mantêm os palpites.
No modo edição, o botão **Buscar capas** procura as capas na RAWG e guarda para todo mundo.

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
| `N` | Adicionar jogo (modo edição) |
| `1`–`5` | Home, Nota Navalha, Promessas, Biblioteca, Sobre |
| `?` | Lista de atalhos |
| Setas | Move a foto focada uma casa no gráfico do jogo |
| `Del` | Tira a nota da foto focada |

## Arquitetura

```
src/
  components/   UI por domínio (ui/ = design system, navalha/, game/, promises/…)
  pages/        Uma página por rota, só composição
  hooks/        Lógica reutilizável (busca, DnD, zoom, filtros na URL, atalhos, backup…)
  services/     Fronteiras externas: repositório (local ou Supabase), API de jogos, backup, imagem
  store/        Zustand: journal (espelho do repositório), editor (senha), settings, ui
  lib/          Funções puras e testadas (nota, filtros, estatísticas, formatação)
  types/        Modelo de domínio
  data/         Constantes: status, membros, navegação, atalhos
  styles/       Tokens do tema (Tailwind v4 @theme) e tipografia das reviews
```

**Decisões principais**

- **Nota Navalha derivada da posição.** Cada jogo guarda a posição de cada apresentador (`ratings: { andre: {x, y}, … }`, 0–1). A nota (`A9`) e a média são sempre calculadas (`lib/grade.ts`, `lib/ratings.ts`), nunca guardadas.
- **Repositório:** `services/repository` tem a mesma interface em duas versões (local e Supabase), escolhida pelas variáveis de ambiente. Stores e componentes não sabem qual está em uso. A escrita é otimista: a tela muda na hora e, se o banco recusar, avisa e recarrega.
- **Outra API de jogos** (ex.: IGDB via proxy): implemente `GameProvider` (`services/games/types.ts`).
- **Tema:** todas as cores, fontes, raios e sombras são tokens em `src/styles/index.css` (`@theme`).
- **Membros das promessas:** `src/data/members.ts` + imagem em `src/assets/members/`.
- **HowLongToBeat** não tem API pública/CORS: o tempo estimado vem do `playtime` da RAWG, é editável, e há link direto para o HLTB.

Imagens de referência da identidade visual: `docs/reference/`.

Dados de jogos fornecidos pela [RAWG](https://rawg.io).
