-- ICM SISTEMA — Atualização 33: resumo do mês para a família, no App
-- A família escolhe o mês e vê, por turma: aulas realizadas, presenças, faltas, faltas justificadas
-- e a frequência; a lista das faltas; os avisos de ausência que ela enviou; e os comunicados do mês.
-- Usa a mesma conferência de matrícula + código do app_faltas.
-- Rode este arquivo uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).

create or replace function public.app_resumo_mes(p_matricula text, p_codigo text, p_mes text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id text := app_conferir_familia(p_matricula, p_codigo);
  v_mes text := coalesce(nullif(p_mes, ''), to_char((now() at time zone 'America/Sao_Paulo')::date, 'YYYY-MM'));
  tids text[]; pids text[]; v_turmas jsonb; v_faltas jsonb; v_aus jsonb; v_com jsonb;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if v_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then return jsonb_build_object('erro', 'Mês inválido.'); end if;

  -- Turmas em que o aluno esteve matriculado (ativas ou que saiu), e seus projetos
  select coalesce(array_agg(distinct m.dados->>'turma_id'), '{}') into tids
    from registros m where m.colecao = 'matriculas' and m.dados->>'aluno_id' = v_id;
  select coalesce(array_agg(distinct t.dados->>'projeto_id'), '{}') into pids
    from registros t where t.colecao = 'turmas' and t.id = any(tids);

  -- Por turma: só aulas realizadas no mês em que o aluno estava na chamada
  select coalesce(jsonb_agg(x order by x->>'turma'), '[]'::jsonb) into v_turmas from (
    select jsonb_build_object('turma', t.dados->>'nome',
             'aulas', count(*), 'P', count(*) filter (where v = 'P'), 'F', count(*) filter (where v = 'F'),
             'J', count(*) filter (where v = 'J'),
             'freq', round(100.0 * count(*) filter (where v in ('P', 'J')) / nullif(count(*), 0))) as x
    from (select a.dados->>'turma_id' as tid, a.dados->'presencas'->>v_id as v from registros a
          where a.colecao = 'aulas' and a.dados->>'turma_id' = any(tids) and a.dados->>'status' = 'realizada'
            and a.dados->>'data' like v_mes || '-%' and a.dados->'presencas' ? v_id) p
    join registros t on t.colecao = 'turmas' and t.id = p.tid
    group by t.id, t.dados->>'nome') s;

  -- Faltas do mês (F = sem justificativa, J = justificada)
  select coalesce(jsonb_agg(jsonb_build_object('data', a.dados->>'data', 'turma', t.dados->>'nome',
           'justificada', a.dados->'presencas'->>v_id = 'J') order by a.dados->>'data'), '[]'::jsonb) into v_faltas
    from registros a join registros t on t.colecao = 'turmas' and t.id = a.dados->>'turma_id'
    where a.colecao = 'aulas' and a.dados->>'turma_id' = any(tids) and a.dados->>'status' = 'realizada'
      and a.dados->>'data' like v_mes || '-%' and a.dados->'presencas'->>v_id in ('F', 'J');

  -- Avisos de ausência que a família enviou para dias do mês
  select coalesce(jsonb_agg(jsonb_build_object('data', r.dados->>'data', 'motivo', r.dados->>'motivo',
           'turma', (select t.dados->>'nome' from registros t where t.colecao = 'turmas' and t.id = r.dados->>'turma_id'))
           order by r.dados->>'data'), '[]'::jsonb) into v_aus
    from registros r where r.colecao = 'avisos_ausencia' and r.dados->>'aluno_id' = v_id and r.dados->>'data' like v_mes || '-%';

  -- Comunicados publicados no mês para todos, para o projeto ou para a turma do aluno
  select coalesce(jsonb_agg(jsonb_build_object('titulo', c.dados->>'titulo', 'texto', c.dados->>'texto', 'em', c.criado_em)
           order by c.criado_em desc), '[]'::jsonb) into v_com
    from registros c where c.colecao = 'comunicados'
      and to_char(c.criado_em at time zone 'America/Sao_Paulo', 'YYYY-MM') = v_mes
      and (c.dados->>'publico' = 'todos' or c.dados->>'projeto_id' = any(pids) or c.dados->>'turma_id' = any(tids));

  return jsonb_build_object('mes', v_mes, 'turmas', v_turmas, 'faltas', v_faltas, 'ausencias', v_aus, 'comunicados', v_com);
end $$;

grant execute on function public.app_resumo_mes(text, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
