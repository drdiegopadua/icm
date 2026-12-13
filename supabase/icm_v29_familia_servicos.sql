-- ICM SISTEMA — Atualização 29: menos trabalho para a equipe
-- 1) Aviso de ausência pela família (antes da aula)
-- 2) Pedido de atualização de cadastro (a secretaria aprova no ICM)
-- 3) Lembrete de aula por push (1 hora antes; ver a função push-lembretes)
-- Rode este arquivo uma vez no SQL Editor do Supabase.

insert into public.acesso (colecao, ler, escrever) values
  ('avisos_ausencia', '{admin,coordenacao,secretaria,professor}', '{}'),
  ('solicitacoes_cadastro', '{admin,coordenacao,secretaria}', '{admin,coordenacao,secretaria}')
on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;

create table if not exists public.lembretes_enviados (
  aluno_id text not null, turma_id text not null, data date not null, enviado_em timestamptz not null default now(),
  primary key (aluno_id, turma_id, data)
);
alter table public.lembretes_enviados enable row level security;   -- sem política: só as funções acessam

-- Aulas da família nos próximos 14 dias que o aluno ainda pode avisar que não vem
create or replace function public.app_avisos_ausencia(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  return jsonb_build_object('itens', coalesce((
    select jsonb_agg(jsonb_build_object('turma_id', r.dados->>'turma_id', 'data', r.dados->>'data', 'motivo', r.dados->>'motivo'))
    from registros r where r.colecao = 'avisos_ausencia' and r.dados->>'aluno_id' = v_id
      and r.dados->>'data' >= current_date::text), '[]'::jsonb));
end $$;

-- Aviso de ausência: a turma precisa ser do aluno, a data precisa ser um dia de aula nos próximos 14 dias
create or replace function public.app_avisar_ausencia(p_matricula text, p_codigo text, p_aluno text, p_turma text, p_data text, p_motivo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_dia date; v_turma registros; v_motivo text := left(trim(coalesce(p_motivo, '')), 200);
  v_agora timestamp := now() at time zone 'America/Sao_Paulo';
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if p_aluno is distinct from v_id then return jsonb_build_object('erro', 'Aluno não confere com a matrícula.'); end if;
  if length(v_motivo) < 2 then return jsonb_build_object('erro', 'Escolha o motivo do aviso.'); end if;
  begin v_dia := p_data::date; exception when others then return jsonb_build_object('erro', 'Data inválida.'); end;
  if v_dia < v_agora::date or v_dia > v_agora::date + 14 then
    return jsonb_build_object('erro', 'Só é possível avisar aulas dos próximos 14 dias.');
  end if;
  select * into v_turma from registros where colecao = 'turmas' and id = p_turma;
  if v_turma.id is null then return jsonb_build_object('erro', 'Turma não encontrada.'); end if;
  if not exists (select 1 from registros m where m.colecao = 'matriculas' and m.dados->>'aluno_id' = v_id
                 and m.dados->>'turma_id' = p_turma and m.dados->>'status' = 'ativo') then
    return jsonb_build_object('erro', 'Esta aula não é de uma turma do aluno.');
  end if;
  if not (v_turma.dados->'dias' @> to_jsonb(extract(dow from v_dia)::int)) then
    return jsonb_build_object('erro', 'Não há aula dessa turma nesse dia.');
  end if;
  if v_dia = v_agora::date and (v_agora::time >= coalesce(nullif(v_turma.dados->>'inicio', '')::time, '00:00'::time)) then
    return jsonb_build_object('erro', 'A aula de hoje já começou.');
  end if;
  if exists (select 1 from registros a where a.colecao = 'avisos_ausencia' and a.dados->>'aluno_id' = v_id
             and a.dados->>'turma_id' = p_turma and a.dados->>'data' = v_dia::text) then
    return jsonb_build_object('erro', 'Você já avisou a ausência nesta aula.');
  end if;
  insert into registros (colecao, id, dados) values ('avisos_ausencia', gen_random_uuid()::text,
    jsonb_build_object('aluno_id', v_id, 'turma_id', p_turma, 'data', v_dia::text, 'motivo', v_motivo, 'criado_em', to_char(v_agora, 'YYYY-MM-DD HH24:MI')));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família (app)', 'aviso_ausencia_app', 'turmas', p_turma, 'Aviso de ausência para ' || v_dia::text || ': ' || v_motivo);
  return jsonb_build_object('ok', true);
end $$;

-- Pedido de atualização de cadastro: só os campos da lista, e a secretaria aprova no ICM
create or replace function public.app_solicitar_atualizacao(p_matricula text, p_codigo text, p_aluno text, p_campos jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_k text; v_v text; v_out jsonb := '{}'::jsonb; v_pend int;
  v_permitidos text[] := array['responsavel.telefone', 'endereco.cep', 'endereco.logradouro', 'endereco.numero', 'endereco.bairro', 'escolaridade.escola'];
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if p_aluno is distinct from v_id then return jsonb_build_object('erro', 'Aluno não confere com a matrícula.'); end if;
  for v_k, v_v in select * from jsonb_each_text(coalesce(p_campos, '{}'::jsonb)) loop
    if v_k = any(v_permitidos) and length(trim(v_v)) > 0 then
      v_out := v_out || jsonb_build_object(v_k, left(trim(v_v), case when v_k = 'responsavel.telefone' then 20 else 120 end));
    end if;
  end loop;
  if v_out = '{}'::jsonb then return jsonb_build_object('erro', 'Preencha pelo menos um campo para atualizar.'); end if;
  select count(*) into v_pend from registros where colecao = 'solicitacoes_cadastro' and dados->>'aluno_id' = v_id and dados->>'status' = 'pendente';
  if v_pend >= 3 then return jsonb_build_object('erro', 'Já há pedidos em análise para este aluno. Aguarde a secretaria.'); end if;
  insert into registros (colecao, id, dados) values ('solicitacoes_cadastro', gen_random_uuid()::text,
    jsonb_build_object('aluno_id', v_id, 'campos', v_out, 'status', 'pendente', 'criado_em', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI')));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família (app)', 'solicitacao_cadastro_app', 'alunos', v_id, 'Pedido de atualização: ' || array_to_string(array(select jsonb_object_keys(v_out)), ', '));
  return jsonb_build_object('ok', true);
end $$;

-- Lembrete: aulas que começam em até 60 minutos, para famílias com aparelho inscrito (uma vez por aluno, turma e dia)
create or replace function public.lembretes_aula_pendentes()
returns table(endpoint text, p256dh text, auth text, titulo text, texto text, url text)
language plpgsql security definer set search_path = public as $$
declare v_agora timestamp := now() at time zone 'America/Sao_Paulo';
begin
  return query
  with turmas_hoje as (
    select x.turma_id, x.nome, x.hora from (
      select t.id as turma_id, coalesce(t.dados->>'nome', 'Aula') as nome,
             case when t.dados->>'inicio' ~ '^\d{1,2}:\d{2}$' then (t.dados->>'inicio')::time end as hora,
             t.dados->'dias' as dias, t.dados->>'status' as status
      from registros t where t.colecao = 'turmas'
    ) x
    where x.hora is not null and coalesce(x.status, '') <> 'encerrada'
      and x.dias @> to_jsonb(extract(dow from v_agora)::int)
      and (v_agora::date + x.hora) > v_agora
      and (v_agora::date + x.hora) <= v_agora + interval '60 minutes'
  ),
  alvos as (
    select distinct m.dados->>'aluno_id' as aluno_id, th.turma_id, th.nome, th.hora
    from turmas_hoje th
    join registros m on m.colecao = 'matriculas' and m.dados->>'turma_id' = th.turma_id and m.dados->>'status' = 'ativo'
    join registros a on a.colecao = 'alunos' and a.id = m.dados->>'aluno_id' and a.dados->>'status' = 'ativo'
    where not exists (select 1 from registros av where av.colecao = 'avisos_ausencia'
                      and av.dados->>'aluno_id' = m.dados->>'aluno_id' and av.dados->>'turma_id' = th.turma_id
                      and av.dados->>'data' = v_agora::date::text)
  ),
  novos as (
    insert into lembretes_enviados (aluno_id, turma_id, data)
    select al.aluno_id, al.turma_id, v_agora::date from alvos al
    on conflict do nothing
    returning aluno_id, turma_id
  )
  select i.endpoint, i.p256dh, i.auth, 'Aula em breve'::text,
         (al.nome || ' começa às ' || to_char(al.hora, 'HH24:MI') || '.')::text, '#/aulas'::text
  from novos n
  join alvos al on al.aluno_id = n.aluno_id and al.turma_id = n.turma_id
  join push_inscricoes i on i.aluno_id = n.aluno_id;
end $$;

grant execute on function public.app_avisos_ausencia(text, text) to anon, authenticated;
grant execute on function public.app_avisar_ausencia(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.app_solicitar_atualizacao(text, text, text, jsonb) to anon, authenticated;
revoke all on function public.lembretes_aula_pendentes() from public, anon, authenticated;
grant execute on function public.lembretes_aula_pendentes() to service_role;
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Agendamento do lembrete (depois de publicar a função push-lembretes; pg_cron e pg_net já ativos):
-- select cron.schedule('lembrete-aula', '*/15 * * * *', $$
--   select net.http_post(
--     url := 'https://syzqaxqwzgcjompqlhjg.supabase.co/functions/v1/push-lembretes',
--     headers := '{"Content-Type":"application/json","Authorization":"Bearer sb_publishable_csL0JsrIatdgCivnI6L58A_T9jFbGQS"}'::jsonb,
--     body := '{}'::jsonb);
-- $$);
