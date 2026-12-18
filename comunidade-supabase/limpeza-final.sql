-- Comunidade Encaixada: limpeza autorizada pelo Caio no chat em 17/12/2026.
-- Rodar DEPOIS de corrigir-salvos.sql, no projeto "Comunidade Encaixada" (sizpkvkmihgcwdjkkhsd).
-- 1) Apaga a tabela antiga arquivo.salvos SOMENTE se estiver vazia (se tiver linhas, não mexe e avisa).
-- 2) Apaga o usuário de teste criado pelo Claude, SOMENTE se ele nunca confirmou o e-mail.

do $$
declare n bigint;
begin
  if exists (select 1 from information_schema.tables where table_schema = 'arquivo' and table_name = 'salvos') then
    execute 'select count(*) from arquivo.salvos' into n;
    if n = 0 then
      drop table arquivo.salvos;
      raise notice 'arquivo.salvos estava vazia e foi apagada';
    else
      raise notice 'arquivo.salvos tem % linhas: NADA foi apagado, avise o Claude', n;
    end if;
  end if;
  if not exists (select 1 from information_schema.tables where table_schema = 'arquivo') then
    drop schema if exists arquivo;
  end if;
end $$;

delete from auth.users
where email = 'teste.claude.1797522590@encaixou.ia.br'
  and email_confirmed_at is null;

-- conferência: as duas contagens têm que dar 0
select
  (select count(*) from information_schema.tables where table_schema = 'arquivo' and table_name = 'salvos') as tabela_antiga,
  (select count(*) from auth.users where email = 'teste.claude.1797522590@encaixou.ia.br') as usuario_teste;
