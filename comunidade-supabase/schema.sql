-- Comunidade Encaixada: Salvos por pessoa e "apagar minha conta".
-- Rodar UMA vez no projeto "Comunidade Encaixada" (sizpkvkmihgcwdjkkhsd), em SQL Editor > New query > Run.
-- Nunca rodar no projeto do CRM. Pode rodar de novo sem estragar nada (é idempotente).

create table if not exists public.salvos (
  user_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  chave     text        not null check (char_length(chave) between 1 and 500),
  criado_em timestamptz not null default now(),
  primary key (user_id, chave)
);

-- cada pessoa só enxerga e mexe nas próprias linhas
alter table public.salvos enable row level security;
revoke all on table public.salvos from anon, authenticated;
grant select, insert, delete on table public.salvos to authenticated;

drop policy if exists "salvos: ver os meus" on public.salvos;
drop policy if exists "salvos: guardar os meus" on public.salvos;
drop policy if exists "salvos: tirar os meus" on public.salvos;
create policy "salvos: ver os meus" on public.salvos for select to authenticated using ((select auth.uid()) = user_id);
create policy "salvos: guardar os meus" on public.salvos for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "salvos: tirar os meus" on public.salvos for delete to authenticated using ((select auth.uid()) = user_id);

-- teto de 1000 Salvos por pessoa, para ninguém encher o banco
create or replace function public.salvos_teto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.salvos where user_id = new.user_id) >= 1000 then
    raise exception 'limite de 1000 salvos';
  end if;
  return new;
end $$;
revoke all on function public.salvos_teto() from public, anon, authenticated;
drop trigger if exists salvos_teto on public.salvos;
create trigger salvos_teto before insert on public.salvos for each row execute function public.salvos_teto();

-- a própria pessoa apaga a própria conta (e os Salvos vão junto, pelo on delete cascade)
create or replace function public.apagar_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'sem sessão';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;
