-- =====================================================================
-- Avisos no Telegram. Rode uma vez no Supabase → SQL Editor → Run.
-- Pode rodar de novo sem perder dados. (Também está no schema.sql.)
--
--   * telegram_sent: o que já foi avisado no grupo, para não repetir.
--     Uma review por jogo; uma Nota Navalha por apresentador por jogo.
--   * claim_telegram: confere a senha de edição e "reserva" o aviso.
--     Só quem tem a senha (os apresentadores) consegue; visitantes não.
--     Devolve false quando o aviso já foi mandado.
--   * release_telegram: desfaz a reserva quando o Telegram falha.
--   * save_telegram_photo / telegram_photo: guardam e devolvem a imagem
--     enviada, que o bot (telegram-bot) reaproveita nos comandos.
-- Quem chama é a Edge Function telegram-notify, não o site.
-- =====================================================================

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
