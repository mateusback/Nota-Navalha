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
-- Quem chama as duas é a Edge Function telegram-notify, não o site.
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
