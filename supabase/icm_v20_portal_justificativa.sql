-- ICM SISTEMA — Atualização 20: a família justifica falta pelo Portal da Família
-- A função confere matrícula + código de acesso (mesma regra do portal_dados), só aceita falta
-- do próprio aluno em turma ativa, nos últimos 30 dias, e grava a falta como justificada.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

create or replace function public.portal_justificar(p_matricula text, p_codigo text, p_aula_id text, p_texto text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a registros; ap registros; au registros; motivo text := trim(coalesce(p_texto, ''));
begin
  select * into a from registros where colecao = 'alunos' and upper(dados->>'matricula') = upper(trim(p_matricula)) and dados->>'status' <> 'desligado';
  select * into ap from registros where colecao = 'alunos_privado' and id = a.id;
  if a.id is null or ap.dados->'acesso_familia'->>'codigo' is distinct from upper(trim(p_codigo)) then
    raise exception 'Matrícula ou código inválidos.';
  end if;
  if length(motivo) < 5 then raise exception 'Escreva o motivo da falta (mínimo 5 caracteres).'; end if;
  select * into au from registros where colecao = 'aulas' and id = p_aula_id;
  if au.id is null then raise exception 'Aula não encontrada.'; end if;
  if au.dados->>'status' <> 'realizada' or au.dados->>'data' < to_char(current_date - 30, 'YYYY-MM-DD') or au.dados->>'data' > to_char(current_date, 'YYYY-MM-DD') then
    raise exception 'Só é possível justificar faltas dos últimos 30 dias.';
  end if;
  if not exists (select 1 from registros m where m.colecao = 'matriculas' and m.dados->>'aluno_id' = a.id and m.dados->>'turma_id' = au.dados->>'turma_id' and m.dados->>'status' = 'ativo') then
    raise exception 'Esta aula não é de uma turma do aluno.';
  end if;
  if au.dados->'presencas'->>a.id is distinct from 'F' then
    raise exception 'Esta falta não está disponível para justificativa.';
  end if;
  update registros set dados = dados || jsonb_build_object(
      'presencas', coalesce(dados->'presencas', '{}'::jsonb) || jsonb_build_object(a.id, 'J'),
      'justificativas', coalesce(dados->'justificativas', '{}'::jsonb) || jsonb_build_object(a.id, 'Justificada pela família: ' || motivo))
    where colecao = 'aulas' and id = p_aula_id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família de ' || (a.dados->>'nome'), 'justificar_falta_portal', 'aulas', p_aula_id, 'Falta justificada pela família: ' || motivo);
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.portal_justificar(text, text, text, text) to anon, authenticated;
