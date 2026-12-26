-- Lynx.ai: tabela do progresso na nuvem, no mesmo projeto Supabase dos outros jogos da Code Fauna
-- (a conta é a mesma; cada jogo guarda o próprio progresso numa tabela).
-- Rode no SQL Editor do Supabase (New query -> cole -> Run). Pode rodar de novo sem problema.

------------------------------------------------------------------------------------------
-- 1. Progresso de quem entra com Google, GitHub ou Microsoft (cada pessoa só lê e grava a própria linha)
------------------------------------------------------------------------------------------
create table if not exists public.progresso_ai (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  dados      jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now()
);
-- limite de tamanho: o progresso das missões, com previsões, erros recentes e revisão, cabe com folga em 200 KB
alter table public.progresso_ai drop constraint if exists progresso_ai_tamanho;
alter table public.progresso_ai add constraint progresso_ai_tamanho check (pg_column_size(dados) < 200000);

-- o projeto não dá permissão automática a tabela nova: o grant é explícito, além das regras de linha
grant select, insert, update, delete on public.progresso_ai to authenticated;
alter table public.progresso_ai enable row level security;

drop policy if exists "ler o proprio progresso" on public.progresso_ai;
create policy "ler o proprio progresso" on public.progresso_ai
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "criar o proprio progresso" on public.progresso_ai;
create policy "criar o proprio progresso" on public.progresso_ai
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "atualizar o proprio progresso" on public.progresso_ai;
create policy "atualizar o proprio progresso" on public.progresso_ai
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "apagar o proprio progresso" on public.progresso_ai;
create policy "apagar o proprio progresso" on public.progresso_ai
  for delete to authenticated using (auth.uid() = user_id);

------------------------------------------------------------------------------------------
-- 2. Apagar a própria conta: a mesma função dos outros jogos (idêntica, pode rodar de novo).
--    O progresso de todos os jogos e os certificados somem junto (on delete cascade).
------------------------------------------------------------------------------------------
create or replace function public.apagar_minha_conta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'é preciso estar logado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

------------------------------------------------------------------------------------------
-- 3. Certificado com código (base comum do hub, docs/certificados.md). As tabelas e funções já existem
--    (code-fauna-tudo.sql). O Lynx.ai guarda as missões como objeto { id: { concluida: true, ... } }
--    em dados.missoes; o curso fecha com as 36 missões (12 mundos × 3) e o projeto final aprovado, que entra em
--    dados.missoes como "projeto-final": { concluida: true, nota, limitacao }. Mínimo = 36 + 1 = 37: com 36 itens
--    (as missões sem o projeto, ou o projeto com uma missão faltando) o banco recusa com curso_incompleto.
--    Missão pulada no "Já sei um pouco" não conta: precisa ser jogada (concluida = true).
------------------------------------------------------------------------------------------
-- O check de certificado_cursos.tabela só aceita tabelas conhecidas. A lista é refeita com todas as tabelas de
-- progresso da coleção (a mesma de code-fauna-oito-jogos.sql), mais progresso_ai e as já cadastradas, para nunca
-- derrubar a linha de outro jogo.
do $$
declare lista text;
begin
  select string_agg(quote_literal(t), ', ' order by t) into lista from (
    select unnest(array['progresso', 'progresso_web', 'progresso_sepia', 'progresso_rs', 'progresso_sql', 'progresso_flow',
                        'progresso_sec', 'progresso_net', 'progresso_sh', 'progresso_math', 'progresso_ux', 'progresso_stat',
                        'progresso_alg', 'progresso_sys', 'progresso_money', 'progresso_fin', 'progresso_sheet', 'progresso_bi',
                        'progresso_cicd', 'progresso_gov', 'progresso_geo', 'progresso_cloud', 'progresso_ino', 'progresso_chain',
                        'progresso_ml', 'progresso_dl', 'progresso_hub', 'progresso_ts', 'progresso_bot', 'progresso_app',
                        'progresso_arch', 'progresso_test', 'progresso_api', 'progresso_mlops', 'progresso_ai']) as t
    union select tabela from public.certificado_cursos) x;
  alter table public.certificado_cursos drop constraint if exists certificado_cursos_tabela_check;
  execute format('alter table public.certificado_cursos add constraint certificado_cursos_tabela_check check (tabela in (%s))', lista);
end $$;
insert into public.certificado_cursos (jogo, sigla, curso_pt, curso_en, tabela, chave, campo_ok, minimo)
values ('ai', 'LNX', 'Lynx.ai · Uso crítico de IA no trabalho', 'Lynx.ai · Critical use of AI at work', 'progresso_ai', 'missoes', 'concluida', 37)
on conflict (jogo) do update set sigla = excluded.sigla, curso_pt = excluded.curso_pt, curso_en = excluded.curso_en,
  tabela = excluded.tabela, chave = excluded.chave, campo_ok = excluded.campo_ok,
  -- rodar de novo nunca rebaixa um mínimo que já tenha subido
  minimo = greatest(public.certificado_cursos.minimo, excluded.minimo);

------------------------------------------------------------------------------------------
-- 4. Métricas anônimas: a tabela eventos (code-fauna-tudo.sql) passa a aceitar jogo = 'ai', sem perder os
--    jogos que já gravam nela. Nunca se grava o que a pessoa digita, só eventos (missão aberta, etapa concluída).
------------------------------------------------------------------------------------------
-- A trava é lida com qualquer caractere entre aspas (não só letras): 'koala-app' tem hífen e não pode cair.
do $$
declare lista text;
begin
  select string_agg(quote_literal(j), ', ' order by j) into lista from (
    select unnest(array['py', 'web', 'lab', 'rs', 'sql', 'flow', 'sec', 'net', 'sh', 'math', 'ux', 'stat', 'alg', 'sys',
                        'money', 'fin', 'sheet', 'bi', 'cicd', 'cloud', 'ino', 'chain', 'gov', 'geo', 'ml', 'dl',
                        'hub', 'ts', 'bot', 'koala-app', 'arch', 'test', 'api', 'mlops', 'ai']) as j
    -- e todos os jogos que a trava atual já aceita, mesmo sem eventos gravados
    union select (regexp_matches(pg_get_constraintdef(oid), '''([^'']+)''', 'g'))[1] from pg_constraint
      where conrelid = 'public.eventos'::regclass and conname in ('eventos_jogo', 'eventos_jogo_check')
    union select distinct jogo from public.eventos) x
  where j is not null;
  alter table public.eventos drop constraint if exists eventos_jogo;
  alter table public.eventos drop constraint if exists eventos_jogo_check;
  execute format('alter table public.eventos add constraint eventos_jogo check (jogo in (%s))', lista);
end $$;
