-- ICM SISTEMA — Atualização 21: faltas no App do Instituto
-- A família vê as faltas seguidas (2 = alerta; 3 ou mais = risco de perder a vaga) e as faltas
-- dos últimos 30 dias que a chamada não justificou. Usa a mesma conferência de matrícula + código
-- do app_familia. Para justificar, o app chama a função portal_justificar (atualização 20).
-- Rode este arquivo depois da atualização 20, uma vez, no SQL Editor do Supabase.

create or replace function public.app_faltas(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id text := app_conferir_familia(p_matricula, p_codigo);
  m record; au record; n int; seg jsonb := '[]'::jsonb; fal jsonb := '[]'::jsonb; v_nome text;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;

  -- Faltas seguidas no fim da sequência de aulas realizadas de cada turma ativa (da mais recente para trás)
  for m in select dados->>'turma_id' as tid from registros
           where colecao = 'matriculas' and dados->>'aluno_id' = v_id and dados->>'status' = 'ativo' loop
    n := 0;
    for au in select dados from registros
              where colecao = 'aulas' and dados->>'turma_id' = m.tid and dados->>'status' = 'realizada' and dados->'presencas' ? v_id
              order by dados->>'data' desc, dados->>'inicio' desc loop
      exit when au.dados->'presencas'->>v_id <> 'F';
      n := n + 1;
    end loop;
    if n >= 2 then
      select dados->>'nome' into v_nome from registros where colecao = 'turmas' and id = m.tid;
      seg := seg || jsonb_build_object('turma', coalesce(v_nome, 'Turma'), 'n', n, 'nivel', case when n >= 3 then 'danger' else 'warn' end);
    end if;
  end loop;

  -- Faltas dos últimos 30 dias sem justificativa (presença 'F'), em turmas ativas do aluno
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'data', x.data, 'inicio', x.inicio, 'turma', x.turma) order by x.data desc), '[]'::jsonb)
    into fal
    from (select a.id, a.dados->>'data' as data, a.dados->>'inicio' as inicio, t.dados->>'nome' as turma
          from registros a
          join registros mt on mt.colecao = 'matriculas' and mt.dados->>'aluno_id' = v_id and mt.dados->>'status' = 'ativo' and mt.dados->>'turma_id' = a.dados->>'turma_id'
          join registros t on t.colecao = 'turmas' and t.id = a.dados->>'turma_id'
          where a.colecao = 'aulas' and a.dados->>'status' = 'realizada' and a.dados->'presencas'->>v_id = 'F'
            and a.dados->>'data' >= to_char(current_date - 30, 'YYYY-MM-DD') and a.dados->>'data' <= to_char(current_date, 'YYYY-MM-DD')) x;

  return jsonb_build_object('seguidas', seg, 'faltas', fal);
end $$;

grant execute on function public.app_faltas(text, text) to anon, authenticated;
