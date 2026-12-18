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
