-- =====================================================================
-- Falha Game Journal — schema do Supabase
--
-- Como usar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Pode rodar de novo sem perder dados (é idempotente).
--
-- Modelo de segurança (sem login, sem backend próprio):
--   * Qualquer pessoa LÊ jogos e histórico (políticas de RLS "select").
--   * Ninguém escreve direto nas tabelas. Toda escrita passa por funções
--     SECURITY DEFINER que conferem a senha de edição (hash bcrypt na
--     tabela private.settings, que a API não expõe).
--   * Votos do público: 1 por navegador por jogo. A tabela de votos não é
--     legível; o site só recebe o resumo agregado por célula.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.games (
  id uuid primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.history (
  id uuid primary key,
  game_id uuid,
  data jsonb not null,
  at timestamptz not null default now()
);
create index if not exists history_at_idx on public.history (at desc);

create table if not exists public.votes (
  game_id uuid not null references public.games (id) on delete cascade,
  voter_id uuid not null,
  x real not null check (x between 0 and 1),
  y real not null check (y between 0 and 1),
  updated_at timestamptz not null default now(),
  primary key (game_id, voter_id)
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.settings (
  id boolean primary key default true check (id),
  edit_password_hash text not null
);

-- ---------------------------------------------------------------------
-- RLS: leitura pública, nenhuma escrita direta
-- ---------------------------------------------------------------------
alter table public.games enable row level security;
alter table public.history enable row level security;
alter table public.votes enable row level security;

drop policy if exists "games are public" on public.games;
create policy "games are public" on public.games for select using (true);

drop policy if exists "history is public" on public.history;
create policy "history is public" on public.history for select using (true);
-- votes: sem política de select de propósito (só via vote_summary).

-- Permissões explícitas (projetos com "Grant API access automatically" desligado):
-- visitantes só podem LER jogos e histórico; nada de escrita direta nem acesso aos votos.
revoke all on public.games, public.history, public.votes from anon, authenticated;
grant select on public.games, public.history to anon, authenticated;

-- ---------------------------------------------------------------------
-- Helpers privados
-- ---------------------------------------------------------------------
create or replace function private.assert_editor(p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.settings s
    where s.edit_password_hash = extensions.crypt(coalesce(p_password, ''), s.edit_password_hash)
  ) then
    raise exception 'invalid_password' using errcode = '28P01';
  end if;
end;
$$;

create or replace function private.clamp01(v real)
returns real language sql immutable as $$ select least(1, greatest(0, v)) $$;

-- ---------------------------------------------------------------------
-- API pública (chamada pelo site via supabase.rpc)
-- ---------------------------------------------------------------------
create or replace function public.verify_edit_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  return true;
exception when sqlstate '28P01' then
  return false;
end;
$$;

create or replace function public.upsert_game(p_password text, p_game jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  insert into public.games (id, data)
  values ((p_game ->> 'id')::uuid, p_game)
  on conflict (id) do update set data = excluded.data, updated_at = now();
end;
$$;

-- Mescla só os campos enviados. As notas (ratings) têm função própria,
-- para que duas pessoas editando ao mesmo tempo não se sobrescrevam.
create or replace function public.patch_game(p_password text, p_id uuid, p_patch jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  update public.games
     set data = data || (p_patch - 'id' - 'ratings' - 'createdAt'),
         updated_at = now()
   where id = p_id;
end;
$$;

create or replace function public.set_rating(p_password text, p_id uuid, p_member text, p_x real, p_y real)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  if p_member !~ '^[a-z0-9_-]{1,32}$' then
    raise exception 'invalid_member';
  end if;
  update public.games
     set data = case
           when p_x is null or p_y is null then data #- array['ratings', p_member]
           else jsonb_set(
             data, '{ratings}',
             coalesce(data -> 'ratings', '{}'::jsonb)
               || jsonb_build_object(p_member, jsonb_build_object('x', private.clamp01(p_x), 'y', private.clamp01(p_y)))
           )
         end
         || jsonb_build_object('updatedAt', to_jsonb(now())),
         updated_at = now()
   where id = p_id;
end;
$$;

create or replace function public.delete_game(p_password text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  delete from public.games where id = p_id;
end;
$$;

create or replace function public.append_history(p_password text, p_entries jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  insert into public.history (id, game_id, data, at)
  select (e ->> 'id')::uuid, nullif(e ->> 'gameId', '')::uuid, e, coalesce((e ->> 'at')::timestamptz, now())
    from jsonb_array_elements(p_entries) e
  on conflict (id) do update set data = excluded.data, at = excluded.at;
  -- Mantém só as 1000 entradas mais recentes.
  delete from public.history
   where id in (select id from public.history order by at desc offset 1000);
end;
$$;

-- Importação de backup: substitui tudo.
create or replace function public.replace_all(p_password text, p_games jsonb, p_history jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  delete from public.history where true;
  delete from public.games where true;
  insert into public.games (id, data)
  select (g ->> 'id')::uuid, g from jsonb_array_elements(p_games) g;
  perform public.append_history(p_password, p_history);
end;
$$;

-- Voto do público. p_x/p_y nulos removem o voto.
create or replace function public.cast_vote(p_game uuid, p_voter uuid, p_x real, p_y real)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_x is null or p_y is null then
    delete from public.votes where game_id = p_game and voter_id = p_voter;
  else
    insert into public.votes (game_id, voter_id, x, y)
    values (p_game, p_voter, private.clamp01(p_x), private.clamp01(p_y))
    on conflict (game_id, voter_id)
      do update set x = excluded.x, y = excluded.y, updated_at = now();
  end if;
end;
$$;

-- Resumo agregado: contagem por célula (linha 0 = A … 9 = J; coluna 0 = 1 … 9 = 10).
create or replace function public.vote_summary(p_game uuid, p_voter uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total', (select count(*) from public.votes where game_id = p_game),
    'cells', coalesce((
      select jsonb_agg(jsonb_build_object('row', r, 'col', c, 'count', n))
        from (
          select least(floor(y * 10), 9)::int as r, least(floor(x * 10), 9)::int as c, count(*)::int as n
            from public.votes where game_id = p_game
           group by 1, 2
        ) cells
    ), '[]'::jsonb),
    'mine', (
      select jsonb_build_object('x', x, 'y', y)
        from public.votes where game_id = p_game and voter_id = p_voter
    )
  );
$$;

-- Só as funções acima são chamáveis pelo site.
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function
  public.verify_edit_password(text),
  public.upsert_game(text, jsonb),
  public.patch_game(text, uuid, jsonb),
  public.set_rating(text, uuid, text, real, real),
  public.delete_game(text, uuid),
  public.append_history(text, jsonb),
  public.replace_all(text, jsonb, jsonb),
  public.cast_vote(uuid, uuid, real, real),
  public.vote_summary(uuid, uuid)
to anon, authenticated;

-- ---------------------------------------------------------------------
-- Tempo real: quem está com o site aberto vê as mudanças na hora.
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'games') then
    alter publication supabase_realtime add table public.games;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'history') then
    alter publication supabase_realtime add table public.history;
  end if;
end;
$$;
-- Bolão do The Game Awards (igual a supabase/bolao.sql).
create table if not exists public.awards (
  year int primary key check (year between 2014 and 2100),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.award_votes (
  year int not null,
  category text not null check (category ~ '^[a-z0-9-]{1,80}$'),
  voter_id uuid not null,
  nominee text not null check (nominee ~ '^[a-z0-9-]{1,80}$'),
  updated_at timestamptz not null default now(),
  primary key (year, category, voter_id)
);

alter table public.awards enable row level security;
alter table public.award_votes enable row level security;
drop policy if exists "awards are public" on public.awards;
create policy "awards are public" on public.awards for select using (true);

revoke all on public.awards, public.award_votes from anon, authenticated;
grant select on public.awards to anon, authenticated;

create or replace function private.assert_slug(v text)
returns void language plpgsql immutable as $$
begin
  if v is null or v !~ '^[a-z0-9-]{1,80}$' then
    raise exception 'invalid_id';
  end if;
end;
$$;

-- Palpite de um apresentador (p_nominee nulo tira o palpite).
create or replace function public.set_award_pick(p_password text, p_year int, p_member text, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  if p_member !~ '^[a-z0-9_-]{1,32}$' then raise exception 'invalid_member'; end if;
  perform private.assert_slug(p_category);
  if p_nominee is not null then perform private.assert_slug(p_nominee); end if;
  insert into public.awards (year) values (p_year) on conflict (year) do nothing;
  update public.awards
     set data = case
           when p_nominee is null then data #- array['picks', p_member, p_category]
           else jsonb_set(
             jsonb_set(data, '{picks}', coalesce(data -> 'picks', '{}'::jsonb)),
             array['picks', p_member],
             coalesce(data #> array['picks', p_member], '{}'::jsonb) || jsonb_build_object(p_category, p_nominee)
           )
         end,
         updated_at = now()
   where year = p_year;
end;
$$;

-- Vencedor de uma categoria (p_nominee nulo desmarca).
create or replace function public.set_award_winner(p_password text, p_year int, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  perform private.assert_slug(p_category);
  if p_nominee is not null then perform private.assert_slug(p_nominee); end if;
  insert into public.awards (year) values (p_year) on conflict (year) do nothing;
  update public.awards
     set data = case
           when p_nominee is null then data #- array['winners', p_category]
           else jsonb_set(data, '{winners}', coalesce(data -> 'winners', '{}'::jsonb) || jsonb_build_object(p_category, p_nominee))
         end,
         updated_at = now()
   where year = p_year;
end;
$$;

-- Capas encontradas por quem edita (mescla com as que já existem).
create or replace function public.set_award_covers(p_password text, p_year int, p_covers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  if jsonb_typeof(p_covers) <> 'object' then raise exception 'invalid_covers'; end if;
  insert into public.awards (year) values (p_year) on conflict (year) do nothing;
  update public.awards
     set data = jsonb_set(data, '{covers}', coalesce(data -> 'covers', '{}'::jsonb) || p_covers),
         updated_at = now()
   where year = p_year;
end;
$$;

-- Voto do público (p_nominee nulo tira o voto).
create or replace function public.cast_award_vote(p_year int, p_voter uuid, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_slug(p_category);
  if p_nominee is null then
    delete from public.award_votes where year = p_year and category = p_category and voter_id = p_voter;
  else
    perform private.assert_slug(p_nominee);
    insert into public.award_votes (year, category, voter_id, nominee)
    values (p_year, p_category, p_voter, p_nominee)
    on conflict (year, category, voter_id) do update set nominee = excluded.nominee, updated_at = now();
  end if;
end;
$$;

-- Contagem por indicado + os votos deste navegador.
create or replace function public.award_votes_summary(p_year int, p_voter uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'counts', coalesce((
      select jsonb_object_agg(category, nominees)
        from (
          select category, jsonb_object_agg(nominee, n) as nominees
            from (
              select category, nominee, count(*)::int as n
                from public.award_votes where year = p_year
               group by 1, 2
            ) c
           group by category
        ) by_cat
    ), '{}'::jsonb),
    'mine', coalesce((
      select jsonb_object_agg(category, nominee)
        from public.award_votes where year = p_year and voter_id = p_voter
    ), '{}'::jsonb)
  );
$$;

-- Quem edita limpa os votos do público: 'navalha' (todos os jogos) ou 'bolao' (um ano).
-- Devolve quantos votos foram apagados.
create or replace function public.clear_public_votes(p_password text, p_scope text, p_year int default null)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  perform private.assert_editor(p_password);
  if p_scope = 'navalha' then
    delete from public.votes where true;
  elsif p_scope = 'bolao' then
    delete from public.award_votes where p_year is null or year = p_year;
  else
    raise exception 'invalid_scope';
  end if;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function
  public.clear_public_votes(text, text, int),
  public.set_award_pick(text, int, text, text, text),
  public.set_award_winner(text, int, text, text),
  public.set_award_covers(text, int, jsonb),
  public.cast_award_vote(int, uuid, text, text),
  public.award_votes_summary(int, uuid)
to anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'awards') then
    alter publication supabase_realtime add table public.awards;
  end if;
end;
$$;

-- Avisos no Telegram (igual a supabase/telegram.sql).

create table if not exists private.telegram_sent (
  game_id uuid not null,
  kind text not null check (kind in ('review', 'nota')),
  member text not null default '',
  sent_at timestamptz not null default now(),
  primary key (game_id, kind, member)
);

create or replace function public.claim_telegram(p_password text, p_game uuid, p_kind text, p_member text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  insert into private.telegram_sent (game_id, kind, member)
  values (p_game, p_kind, coalesce(p_member, ''))
  on conflict do nothing;
  return found;
end;
$$;

create or replace function public.release_telegram(p_password text, p_game uuid, p_kind text, p_member text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  delete from private.telegram_sent
  where game_id = p_game and kind = p_kind and member = coalesce(p_member, '');
end;
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function
  public.claim_telegram(text, uuid, text, text),
  public.release_telegram(text, uuid, text, text)
to anon, authenticated;

-- Imagem que o aviso mandou (file_id do Telegram), para o bot reenviar
-- nos comandos /nota e /review sem gerar de novo.
alter table private.telegram_sent add column if not exists file_id text;

create or replace function public.save_telegram_photo(p_password text, p_game uuid, p_kind text, p_member text, p_file_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_password);
  update private.telegram_sent set file_id = p_file_id
  where game_id = p_game and kind = p_kind and member = coalesce(p_member, '');
end;
$$;

-- Só o bot (chave service_role) lê: a imagem mais recente do jogo daquele tipo.
create or replace function public.telegram_photo(p_game uuid, p_kind text)
returns text
language sql
security definer
set search_path = ''
as $$
  select s.file_id from private.telegram_sent s
  where s.game_id = p_game and s.kind = p_kind and s.file_id is not null
  order by s.sent_at desc
  limit 1;
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.telegram_photo(uuid, text) from public, anon, authenticated;
grant execute on function public.telegram_photo(uuid, text) to service_role;
grant execute on function public.save_telegram_photo(text, uuid, text, text, text) to anon, authenticated;

-- =====================================================================
-- DEFINA A SENHA DE EDIÇÃO (rode separadamente, trocando a senha):
--
-- insert into private.settings (edit_password_hash)
-- values (extensions.crypt('TROQUE-ESTA-SENHA', extensions.gen_salt('bf')))
-- on conflict (id) do update set edit_password_hash = excluded.edit_password_hash;
-- =====================================================================
