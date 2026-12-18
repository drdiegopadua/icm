-- =====================================================================
-- ICM SISTEMA — Atualização 37: nada que a família pede altera o cadastro sem aceite
-- (rodar UMA vez no SQL Editor, depois da v20, v26 e v29; pode rodar de novo sem problema)
--
-- Antes, a troca do ponto da van e a justificativa de falta gravavam direto no banco.
-- Agora viram PEDIDO e chegam no ICM em Comunidade > Pedidos das famílias, junto com a
-- atualização de cadastro. Só muda o dado quando a secretaria, a coordenação ou a
-- administração aceita.
-- =====================================================================

insert into public.acesso (colecao, ler, escrever) values
  ('solicitacoes_justificativa', '{admin,coordenacao,secretaria}', '{}')   -- só as funções abaixo gravam
on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;

-- 1) Ponto da van: registra o pedido (um por aluno; pedir de novo troca o pedido que está em análise)
create or replace function public.app_atualizar_ponto_van(p_matricula text, p_codigo text, p_ponto text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_ponto text := trim(coalesce(p_ponto, '')); r registros; v_ped text;
  v_agora text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI');
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if length(v_ponto) < 2 or length(v_ponto) > 60 then return jsonb_build_object('erro', 'Escolha um ponto de embarque.'); end if;
  select * into r from registros where colecao = 'alunos' and id = v_id for update;
  if r.id is null then return jsonb_build_object('erro', 'Aluno não encontrado.'); end if;
  if coalesce((r.dados->'van'->>'usa')::boolean, false) = false then
    return jsonb_build_object('erro', 'Este aluno não usa a van.');
  end if;
  if r.dados->'van'->>'ponto' = v_ponto then return jsonb_build_object('erro', 'Este já é o ponto do aluno.'); end if;
  select id into v_ped from registros where colecao = 'solicitacoes_cadastro' and dados->>'aluno_id' = v_id
    and dados->>'status' = 'pendente' and dados->'campos' ? 'van.ponto' limit 1;
  if v_ped is not null then
    update registros set dados = dados || jsonb_build_object('campos', (dados->'campos') || jsonb_build_object('van.ponto', v_ponto), 'criado_em', v_agora)
      where colecao = 'solicitacoes_cadastro' and id = v_ped;
  else
    insert into registros (colecao, id, dados) values ('solicitacoes_cadastro', gen_random_uuid()::text,
      jsonb_build_object('aluno_id', v_id, 'campos', jsonb_build_object('van.ponto', v_ponto), 'status', 'pendente', 'criado_em', v_agora));
  end if;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família (app)', 'pedido_ponto_van_app', 'alunos', v_id,
            'Pedido de troca do ponto da van para "' || v_ponto || '" (atual: "' || coalesce(r.dados->'van'->>'ponto', '') || '")');
  return jsonb_build_object('ok', true, 'pendente', true);
end $$;

-- 2) Justificativa de falta (App e Portal da Família): a falta continua como falta até o aceite
create or replace function public.portal_justificar(p_matricula text, p_codigo text, p_aula_id text, p_texto text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); a registros; au registros; motivo text := left(trim(coalesce(p_texto, '')), 500);
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  -- devolve (em vez de raise) para a tentativa errada ficar registrada no limite de tentativas
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  select * into a from registros where colecao = 'alunos' and id = v_id for update;
  if length(motivo) < 5 then raise exception 'Escreva o motivo da falta (mínimo 5 caracteres).'; end if;
  select * into au from registros where colecao = 'aulas' and id = p_aula_id;
  if au.id is null then raise exception 'Aula não encontrada.'; end if;
  if au.dados->>'status' is distinct from 'realizada' or au.dados->>'data' < (v_hoje - 30)::text or au.dados->>'data' > v_hoje::text then
    raise exception 'Só é possível justificar faltas dos últimos 30 dias.';
  end if;
  if not exists (select 1 from registros m where m.colecao = 'matriculas' and m.dados->>'aluno_id' = v_id and m.dados->>'turma_id' = au.dados->>'turma_id' and m.dados->>'status' = 'ativo') then
    raise exception 'Esta aula não é de uma turma do aluno.';
  end if;
  if au.dados->'presencas'->>v_id is distinct from 'F' then
    raise exception 'Esta falta não está disponível para justificativa.';
  end if;
  if exists (select 1 from registros s where s.colecao = 'solicitacoes_justificativa' and s.dados->>'aluno_id' = v_id
             and s.dados->>'aula_id' = p_aula_id and s.dados->>'status' = 'pendente') then
    raise exception 'Esta justificativa já foi enviada e está em análise.';
  end if;
  insert into registros (colecao, id, dados) values ('solicitacoes_justificativa', gen_random_uuid()::text,
    jsonb_build_object('aluno_id', v_id, 'aula_id', p_aula_id, 'turma_id', au.dados->>'turma_id', 'data', au.dados->>'data', 'motivo', motivo,
      'status', 'pendente', 'criado_em', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI')));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família de ' || (a.dados->>'nome'), 'pedido_justificativa', 'aulas', p_aula_id, 'Justificativa enviada para aceite: ' || motivo);
  return jsonb_build_object('ok', true, 'pendente', true);
end $$;

-- 3) ICM: aceitar ou recusar a justificativa (muda só a presença deste aluno nesta aula)
create or replace function public.resolver_justificativa(p_id text, p_aceitar boolean, p_motivo text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare s registros; au registros; v_nome text; v_al text;
begin
  if not coalesce(pode_gravar('solicitacoes_cadastro', p_id, '{}'::jsonb), false) then
    raise exception 'Só a secretaria, a coordenação ou a administração respondem os pedidos.';
  end if;
  select * into s from registros where colecao = 'solicitacoes_justificativa' and id = p_id for update;
  if s.id is null then raise exception 'Pedido não encontrado.'; end if;
  if s.dados->>'status' <> 'pendente' then raise exception 'Este pedido já foi respondido.'; end if;
  select nome into v_nome from perfis where id = auth.uid();
  v_al := s.dados->>'aluno_id';
  if p_aceitar then
    select * into au from registros where colecao = 'aulas' and id = s.dados->>'aula_id' for update;
    if au.id is null then raise exception 'A aula deste pedido não existe mais. Recuse o pedido.'; end if;
    if au.dados->'presencas'->>v_al = 'F' then
      update registros set dados = dados || jsonb_build_object(
          'presencas', (dados->'presencas') || jsonb_build_object(v_al, 'J'),
          'justificativas', coalesce(dados->'justificativas', '{}'::jsonb) || jsonb_build_object(v_al, 'Justificada pela família: ' || (s.dados->>'motivo')))
        where colecao = 'aulas' and id = au.id;
    elsif au.dados->'presencas'->>v_al is distinct from 'J' then
      raise exception 'A chamada desta aula mudou e não há mais falta para justificar. Recuse o pedido.';
    end if;
  end if;
  update registros set dados = dados || jsonb_build_object('status', case when p_aceitar then 'aplicada' else 'recusada' end,
      'resolvido_em', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'), 'resolvido_por', coalesce(v_nome, ''),
      'motivo_recusa', case when p_aceitar then '' else left(trim(coalesce(p_motivo, '')), 200) end)
    where colecao = 'solicitacoes_justificativa' and id = p_id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, coalesce(v_nome, ''), case when p_aceitar then 'aceitar_justificativa' else 'recusar_justificativa' end, 'aulas', s.dados->>'aula_id',
            'Justificativa da família ' || case when p_aceitar then 'aceita' else 'recusada' end || ': ' || coalesce(s.dados->>'motivo', ''));
  return jsonb_build_object('ok', true);
end $$;

-- 4) App e Portal: a família acompanha os pedidos (pendentes e os respondidos nos últimos 60 dias)
create or replace function public.app_pedidos(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  return jsonb_build_object('itens', coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'tipo', case when r.colecao = 'solicitacoes_justificativa' then 'justificativa' else 'cadastro' end,
        'status', r.dados->>'status', 'criado_em', r.dados->>'criado_em', 'campos', r.dados->'campos',
        'aula_id', r.dados->>'aula_id', 'data', r.dados->>'data', 'motivo', r.dados->>'motivo',
        'motivo_recusa', coalesce(r.dados->>'motivo_recusa', '')) order by r.dados->>'criado_em' desc)
    from registros r
    where r.colecao in ('solicitacoes_cadastro', 'solicitacoes_justificativa') and r.dados->>'aluno_id' = v_id
      and (r.dados->>'status' = 'pendente' or r.dados->>'criado_em' >= to_char(now() - interval '60 days', 'YYYY-MM-DD'))), '[]'::jsonb));
end $$;

revoke all on function public.resolver_justificativa(text, boolean, text) from public, anon;
grant execute on function public.resolver_justificativa(text, boolean, text) to authenticated;
grant execute on function public.app_atualizar_ponto_van(text, text, text), public.portal_justificar(text, text, text, text),
  public.app_pedidos(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
