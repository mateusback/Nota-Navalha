-- =====================================================================
-- Bolão do The Game Awards. Rode uma vez no Supabase → SQL Editor → Run.
-- Pode rodar de novo sem perder dados. (Também está no schema.sql.)
-- Inclui também a limpeza dos votos do público (Ajustes → Votos do público).
--
--   * awards: um registro por ano com os palpites dos apresentadores,
--     os vencedores e as capas. Leitura pública; escrita só com a senha.
--   * award_votes: voto do público, 1 por navegador por categoria.
--     Não é legível; o site recebe só a contagem.
-- =====================================================================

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
