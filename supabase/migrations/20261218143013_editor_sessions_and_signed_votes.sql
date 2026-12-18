-- =====================================================================
-- 1. Sessões de edição com limite de tentativas
--
--   A senha só é conferida em editor_login, que conta as tentativas
--   erradas e bloqueia por um tempo. Acertando, devolve um token aleatório
--   (o banco guarda só o hash) que as funções de escrita exigem no lugar
--   da senha. Assim não dá para testar senhas por outra função: num
--   "raise" o Postgres desfaz tudo, inclusive o registro da tentativa.
--
--   Limites: 5 erros em 15 min pelo mesmo endereço, e 20 erros por hora
--   no total (o endereço do pedido pode ser forjado; o teto geral não).
--   Quem já está com o modo edição aberto não é afetado pelo bloqueio.
--
-- 2. Voto do público ligado a um login anônimo do Supabase
--
--   O voto usa auth.uid() em vez de um id mandado pelo navegador, então
--   um script não inventa eleitores à vontade: criar logins anônimos tem
--   limite por IP no Supabase. Precisa de "Allow anonymous sign-ins"
--   ligado em Authentication → Sign In / Providers.
--   adopt_votes passa os votos de um id antigo para o login novo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Sessões e tentativas
-- ---------------------------------------------------------------------
create table if not exists private.editor_sessions (
  token_hash text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists private.login_failures (
  id bigint generated always as identity primary key,
  client text not null,
  at timestamptz not null default now()
);
create index if not exists login_failures_at_idx on private.login_failures (at);
create index if not exists login_failures_client_at_idx on private.login_failures (client, at);

-- Endereço de quem chama, pelos cabeçalhos que o PostgREST repassa.
create or replace function private.client_address()
returns text
language sql
stable
set search_path = ''
as $$
  with h as (select nullif(current_setting('request.headers', true), '')::json as j)
  select coalesce(
    nullif(trim((select j ->> 'cf-connecting-ip' from h)), ''),
    nullif(trim(split_part(coalesce((select j ->> 'x-forwarded-for' from h), ''), ',', 1)), ''),
    'unknown'
  );
$$;

create or replace function private.token_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$ select encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') $$;

-- Confere a senha (com limite) e abre uma sessão. Senha errada: null.
create or replace function public.editor_login(p_password text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client text := private.client_address();
  v_token text;
begin
  -- Um login por vez: sem isso, pedidos em paralelo passariam todos pela contagem.
  perform pg_advisory_xact_lock(hashtext('editor_login'));

  delete from private.login_failures where at < now() - interval '1 day';
  if (select count(*) from private.login_failures where client = v_client and at > now() - interval '15 minutes') >= 5
     or (select count(*) from private.login_failures where at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many_attempts' using errcode = 'PT429';
  end if;

  if not exists (
    select 1 from private.settings s
    where s.edit_password_hash = extensions.crypt(coalesce(p_password, ''), s.edit_password_hash)
  ) then
    insert into private.login_failures (client) values (v_client);
    return null;
  end if;

  delete from private.login_failures where client = v_client;
  delete from private.editor_sessions where expires_at < now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.editor_sessions (token_hash, expires_at)
  values (private.token_hash(v_token), now() + interval '180 days');
  return v_token;
end;
$$;

create or replace function public.editor_logout(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$ delete from private.editor_sessions where token_hash = private.token_hash(p_token) $$;

-- A senha não é mais aceita nas funções de escrita: sai a conferência antiga.
drop function if exists public.verify_edit_password(text);
drop function if exists private.assert_editor(text);

-- Sessão válida ou erro 28P01. Cada uso empurra a validade para frente.
create or replace function private.assert_editor(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update private.editor_sessions
     set expires_at = now() + interval '180 days'
   where token_hash = private.token_hash(p_token) and expires_at > now();
  if not found then
    raise exception 'invalid_session' using errcode = '28P01';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Funções de escrita: p_password vira p_token (mesmo corpo de antes)
-- ---------------------------------------------------------------------
drop function if exists public.upsert_game(text, jsonb);
create or replace function public.upsert_game(p_token text, p_game jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  insert into public.games (id, data)
  values ((p_game ->> 'id')::uuid, p_game)
  on conflict (id) do update set data = excluded.data, updated_at = now();
end;
$$;

-- Mescla só os campos enviados. As notas (ratings) têm função própria,
-- para que duas pessoas editando ao mesmo tempo não se sobrescrevam.
drop function if exists public.patch_game(text, uuid, jsonb);
create or replace function public.patch_game(p_token text, p_id uuid, p_patch jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  update public.games
     set data = data || (p_patch - 'id' - 'ratings' - 'createdAt'),
         updated_at = now()
   where id = p_id;
end;
$$;

drop function if exists public.set_rating(text, uuid, text, real, real);
create or replace function public.set_rating(p_token text, p_id uuid, p_member text, p_x real, p_y real)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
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

drop function if exists public.delete_game(text, uuid);
create or replace function public.delete_game(p_token text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  delete from public.games where id = p_id;
end;
$$;

drop function if exists public.append_history(text, jsonb);
create or replace function public.append_history(p_token text, p_entries jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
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
drop function if exists public.replace_all(text, jsonb, jsonb);
create or replace function public.replace_all(p_token text, p_games jsonb, p_history jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  delete from public.history where true;
  delete from public.games where true;
  insert into public.games (id, data)
  select (g ->> 'id')::uuid, g from jsonb_array_elements(p_games) g;
  perform public.append_history(p_token, p_history);
end;
$$;

drop function if exists public.set_award_pick(text, int, text, text, text);
create or replace function public.set_award_pick(p_token text, p_year int, p_member text, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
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

drop function if exists public.set_award_winner(text, int, text, text);
create or replace function public.set_award_winner(p_token text, p_year int, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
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

drop function if exists public.set_award_covers(text, int, jsonb);
create or replace function public.set_award_covers(p_token text, p_year int, p_covers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  if jsonb_typeof(p_covers) <> 'object' then raise exception 'invalid_covers'; end if;
  insert into public.awards (year) values (p_year) on conflict (year) do nothing;
  update public.awards
     set data = jsonb_set(data, '{covers}', coalesce(data -> 'covers', '{}'::jsonb) || p_covers),
         updated_at = now()
   where year = p_year;
end;
$$;

-- Quem edita limpa os votos do público: 'navalha' (todos os jogos) ou 'bolao' (um ano).
drop function if exists public.clear_public_votes(text, text, int);
create or replace function public.clear_public_votes(p_token text, p_scope text, p_year int default null)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  perform private.assert_editor(p_token);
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

drop function if exists public.claim_telegram(text, uuid, text, text);
create or replace function public.claim_telegram(p_token text, p_game uuid, p_kind text, p_member text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  insert into private.telegram_sent (game_id, kind, member)
  values (p_game, p_kind, coalesce(p_member, ''))
  on conflict do nothing;
  return found;
end;
$$;

drop function if exists public.release_telegram(text, uuid, text, text);
create or replace function public.release_telegram(p_token text, p_game uuid, p_kind text, p_member text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  delete from private.telegram_sent
  where game_id = p_game and kind = p_kind and member = coalesce(p_member, '');
end;
$$;

drop function if exists public.save_telegram_photo(text, uuid, text, text, text);
create or replace function public.save_telegram_photo(p_token text, p_game uuid, p_kind text, p_member text, p_file_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_editor(p_token);
  update private.telegram_sent set file_id = p_file_id
  where game_id = p_game and kind = p_kind and member = coalesce(p_member, '');
end;
$$;

-- ---------------------------------------------------------------------
-- Votos do público com login anônimo
-- ---------------------------------------------------------------------
create or replace function private.require_voter()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v uuid := auth.uid();
begin
  if v is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  return v;
end;
$$;

drop function if exists public.cast_vote(uuid, uuid, real, real);
create or replace function public.cast_vote(p_game uuid, p_x real, p_y real)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid := private.require_voter();
begin
  if p_x is null or p_y is null then
    delete from public.votes where game_id = p_game and voter_id = v;
  else
    insert into public.votes (game_id, voter_id, x, y)
    values (p_game, v, private.clamp01(p_x), private.clamp01(p_y))
    on conflict (game_id, voter_id)
      do update set x = excluded.x, y = excluded.y, updated_at = now();
  end if;
end;
$$;

-- Resumo agregado: contagem por célula (linha 0 = A … 9 = J; coluna 0 = 1 … 9 = 10).
-- "mine" só vem para quem está logado (anônimo).
drop function if exists public.vote_summary(uuid, uuid);
create or replace function public.vote_summary(p_game uuid)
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
        from public.votes where game_id = p_game and voter_id = auth.uid()
    )
  );
$$;

drop function if exists public.cast_award_vote(int, uuid, text, text);
create or replace function public.cast_award_vote(p_year int, p_category text, p_nominee text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid := private.require_voter();
begin
  perform private.assert_slug(p_category);
  if p_nominee is null then
    delete from public.award_votes where year = p_year and category = p_category and voter_id = v;
  else
    perform private.assert_slug(p_nominee);
    insert into public.award_votes (year, category, voter_id, nominee)
    values (p_year, p_category, v, p_nominee)
    on conflict (year, category, voter_id) do update set nominee = excluded.nominee, updated_at = now();
  end if;
end;
$$;

drop function if exists public.award_votes_summary(int, uuid);
create or replace function public.award_votes_summary(p_year int)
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
        from public.award_votes where year = p_year and voter_id = auth.uid()
    ), '{}'::jsonb)
  );
$$;

-- Passa os votos de um id antigo (de antes do login anônimo) para quem
-- está logado. Move, não copia: não serve para multiplicar votos. Ids de
-- login de verdade não são aceitos, só os antigos gerados no navegador.
create or replace function public.adopt_votes(p_old_voter uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid := private.require_voter();
begin
  if p_old_voter is null or p_old_voter = v or exists (select 1 from auth.users u where u.id = p_old_voter) then
    return;
  end if;

  insert into public.votes (game_id, voter_id, x, y, updated_at)
  select game_id, v, x, y, updated_at from public.votes where voter_id = p_old_voter
  on conflict (game_id, voter_id) do nothing;
  delete from public.votes where voter_id = p_old_voter;

  insert into public.award_votes (year, category, voter_id, nominee, updated_at)
  select year, category, v, nominee, updated_at from public.award_votes where voter_id = p_old_voter
  on conflict (year, category, voter_id) do nothing;
  delete from public.award_votes where voter_id = p_old_voter;
end;
$$;

-- ---------------------------------------------------------------------
-- Permissões. Função nova nasce executável por PUBLIC: fecha tudo e
-- abre só o que o site usa.
-- ---------------------------------------------------------------------
revoke execute on all functions in schema private from public, anon, authenticated;

revoke execute on function
  public.editor_login(text),
  public.editor_logout(text),
  public.upsert_game(text, jsonb),
  public.patch_game(text, uuid, jsonb),
  public.set_rating(text, uuid, text, real, real),
  public.delete_game(text, uuid),
  public.append_history(text, jsonb),
  public.replace_all(text, jsonb, jsonb),
  public.set_award_pick(text, int, text, text, text),
  public.set_award_winner(text, int, text, text),
  public.set_award_covers(text, int, jsonb),
  public.clear_public_votes(text, text, int),
  public.claim_telegram(text, uuid, text, text),
  public.release_telegram(text, uuid, text, text),
  public.save_telegram_photo(text, uuid, text, text, text),
  public.cast_vote(uuid, real, real),
  public.vote_summary(uuid),
  public.cast_award_vote(int, text, text),
  public.award_votes_summary(int),
  public.adopt_votes(uuid)
from public;

-- Edição: qualquer um pode chamar, o token decide.
grant execute on function
  public.editor_login(text),
  public.editor_logout(text),
  public.upsert_game(text, jsonb),
  public.patch_game(text, uuid, jsonb),
  public.set_rating(text, uuid, text, real, real),
  public.delete_game(text, uuid),
  public.append_history(text, jsonb),
  public.replace_all(text, jsonb, jsonb),
  public.set_award_pick(text, int, text, text, text),
  public.set_award_winner(text, int, text, text),
  public.set_award_covers(text, int, jsonb),
  public.clear_public_votes(text, text, int),
  public.claim_telegram(text, uuid, text, text),
  public.release_telegram(text, uuid, text, text),
  public.save_telegram_photo(text, uuid, text, text, text),
  public.vote_summary(uuid),
  public.award_votes_summary(int)
to anon, authenticated;

-- Votar exige login (anônimo).
revoke execute on function
  public.cast_vote(uuid, real, real),
  public.cast_award_vote(int, text, text),
  public.adopt_votes(uuid)
from anon;
grant execute on function
  public.cast_vote(uuid, real, real),
  public.cast_award_vote(int, text, text),
  public.adopt_votes(uuid)
to authenticated;
