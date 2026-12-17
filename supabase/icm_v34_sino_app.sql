-- ICM SISTEMA — Atualização 34: sininho do App com avisos reais
-- O sino passa a mostrar:
--  - as notificações enviadas pela tela "Avisos no celular" do ICM (agora ficam guardadas);
--  - os comunicados do Instituto para todos, para o projeto ou para a turma do aluno;
--  - autorizações esperando a assinatura da família;
--  - faltas dos últimos 30 dias ainda sem justificativa.
-- Rode este arquivo uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).

-- Notificações enviadas (alunos vazio = aviso geral, para todos)
create table if not exists public.push_enviados (
  id bigserial primary key,
  titulo text not null,
  texto text not null,
  url text,
  alunos text[],
  enviado_por text,
  criado_em timestamptz not null default now()
);
alter table public.push_enviados enable row level security;   -- sem política: só as funções leem e gravam

-- ICM: registra a notificação logo depois de enviada (só direção e coordenação, as mesmas que podem enviar)
create or replace function public.registrar_push_enviado(p_titulo text, p_texto text, p_url text default null, p_alunos text[] default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if public.meu_papel() not in ('admin', 'coordenacao') then return jsonb_build_object('erro', 'Sem permissão.'); end if;
  if coalesce(trim(p_titulo), '') = '' or coalesce(trim(p_texto), '') = '' then return jsonb_build_object('erro', 'Informe título e texto.'); end if;
  insert into push_enviados (titulo, texto, url, alunos, enviado_por)
  values (left(trim(p_titulo), 80), left(trim(p_texto), 240), left(p_url, 200),
          case when coalesce(array_length(p_alunos, 1), 0) = 0 then null else p_alunos end,
          (select nome from perfis where id = auth.uid()));
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.registrar_push_enviado(text, text, text, text[]) from public, anon;
grant execute on function public.registrar_push_enviado(text, text, text, text[]) to authenticated;

-- App sem login: só os avisos gerais dos últimos 45 dias
create or replace function public.app_sino_publico() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('itens', coalesce(jsonb_agg(jsonb_build_object(
      'id', 'push:' || id, 'tipo', 'aviso', 'titulo', titulo, 'texto', texto, 'url', url, 'em', criado_em) order by criado_em desc), '[]'::jsonb))
  from (select * from push_enviados where alunos is null and criado_em > now() - interval '45 days'
        order by criado_em desc limit 20) p;
$$;
grant execute on function public.app_sino_publico() to anon, authenticated;

-- App da família (matrícula + código): avisos do aluno
create or replace function public.app_sino(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); tids text[]; pids text[]; v jsonb := '[]'::jsonb;
  n_faltas int; ult_falta text;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;

  select coalesce(array_agg(distinct m.dados->>'turma_id'), '{}') into tids
    from registros m where m.colecao = 'matriculas' and m.dados->>'aluno_id' = v_id and m.dados->>'status' = 'ativo';
  select coalesce(array_agg(distinct t.dados->>'projeto_id'), '{}') into pids
    from registros t where t.colecao = 'turmas' and t.id = any(tids);

  -- Notificações enviadas pelo ICM: gerais ou para este aluno
  v := v || coalesce((select jsonb_agg(jsonb_build_object('id', 'push:' || id, 'tipo', 'aviso', 'titulo', titulo, 'texto', texto,
             'url', url, 'em', criado_em))
           from (select * from push_enviados where (alunos is null or v_id = any(alunos))
                   and criado_em > now() - interval '45 days' order by criado_em desc limit 20) p), '[]'::jsonb);

  -- Comunicados do Instituto
  v := v || coalesce((select jsonb_agg(jsonb_build_object('id', 'com:' || c.id, 'tipo', 'comunicado', 'titulo', c.dados->>'titulo',
             'texto', c.dados->>'texto', 'em', c.criado_em))
           from (select * from registros where colecao = 'comunicados' and criado_em > now() - interval '45 days'
                   and (dados->>'publico' = 'todos' or dados->>'projeto_id' = any(pids) or dados->>'turma_id' = any(tids))
                 order by criado_em desc limit 20) c), '[]'::jsonb);

  -- Autorizações esperando a família
  v := v || coalesce((select jsonb_agg(jsonb_build_object('id', 'aut:' || r.id, 'tipo', 'autorizacao',
             'titulo', 'Autorização para assinar', 'texto', coalesce(r.dados->>'titulo', 'Autorização') ||
               case when coalesce(r.dados->>'prazo', '') ~ '^\d{4}-\d{2}-\d{2}' then ' · responder até ' || to_char(left(r.dados->>'prazo', 10)::date, 'DD/MM') else '' end,
             'url', '#/servicos', 'em', r.criado_em))
           from registros r where r.colecao = 'autorizacoes' and r.dados->>'aluno_id' = v_id
             and coalesce(r.dados->>'status', 'pendente') = 'pendente'), '[]'::jsonb);

  -- Faltas dos últimos 30 dias sem justificativa (um item só, com a quantidade)
  select count(*), max(a.dados->>'data') into n_faltas, ult_falta
    from registros a where a.colecao = 'aulas' and a.dados->>'turma_id' = any(tids) and a.dados->>'status' = 'realizada'
      and a.dados->'presencas'->>v_id = 'F'
      and a.dados->>'data' >= to_char(current_date - 30, 'YYYY-MM-DD');
  if n_faltas > 0 then
    v := v || jsonb_build_array(jsonb_build_object('id', 'falta:' || ult_falta || ':' || n_faltas, 'tipo', 'falta',
           'titulo', n_faltas || ' falta(s) sem justificativa', 'texto', 'Nos últimos 30 dias. Toque para justificar na tela inicial.',
           'url', '#/inicio', 'em', ult_falta));
  end if;

  return jsonb_build_object('itens', v);
end $$;
grant execute on function public.app_sino(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
