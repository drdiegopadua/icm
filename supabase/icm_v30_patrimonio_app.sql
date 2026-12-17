-- ICM SISTEMA — Atualização 30: patrimônio pelo App (equipe com acesso de administrador)
-- Cadastrar bens, emprestar, receber e anexar fotos do estado com legenda.
-- Só admin e coordenação (app_papel_equipe = 'coordenacao') podem usar estas funções.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

create or replace function public.app_eh_coordenacao() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_papel_equipe() = 'coordenacao', false)
$$;

create or replace function public.app_nome_equipe() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nome from perfis where id = auth.uid()), 'Equipe')
$$;

-- Lista do patrimônio (sem as fotos, para ficar leve)
create or replace function public.app_patrimonio_lista() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  select coalesce(jsonb_agg(s.x order by s.x->>'tombo'), '[]'::jsonb) into v from (
    select jsonb_build_object(
      'id', p.id, 'tombo', p.dados->>'tombo', 'nome', p.dados->>'nome', 'categoria', p.dados->>'categoria',
      'local', p.dados->>'local', 'estado', p.dados->>'estado', 'situacao', p.dados->>'situacao',
      'quantidade', coalesce((p.dados->>'quantidade')::int, 1),
      'emprestados', coalesce((select sum((e.dados->>'quantidade')::int) from registros e
                               where e.colecao = 'emprestimos' and e.dados->>'item_id' = p.id and e.dados->>'status' = 'ativo'), 0),
      'emprestavel', coalesce((p.dados->>'emprestavel')::boolean, false),
      'qtd_fotos', jsonb_array_length(coalesce(p.dados->'fotos', '[]'::jsonb))) as x
    from registros p where p.colecao = 'patrimonio'
  ) s;
  return jsonb_build_object('itens', v);
end $$;

-- Um bem com as fotos, as legendas e os empréstimos
create or replace function public.app_patrimonio_detalhe(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r registros; v_emp jsonb;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  select * into r from registros where colecao = 'patrimonio' and id = p_id;
  if r.id is null then return jsonb_build_object('erro', 'Bem não encontrado.'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'numero', e.dados->>'numero', 'status', e.dados->>'status', 'quantidade', (e.dados->>'quantidade')::int,
      'data_saida', e.dados->>'data_saida', 'previsao', e.dados->>'previsao_devolucao', 'data_devolucao', e.dados->>'data_devolucao',
      'estado_devolucao', e.dados->>'estado_devolucao',
      'tomador', case when e.dados->>'tipo_tomador' = 'aluno'
                   then coalesce((select a.dados->>'nome' from registros a where a.colecao = 'alunos' and a.id = e.dados->>'aluno_id'), '?')
                   else coalesce(e.dados->'terceiro'->>'nome', '?') end)
    order by e.dados->>'data_saida' desc), '[]'::jsonb) into v_emp
  from registros e where e.colecao = 'emprestimos' and e.dados->>'item_id' = p_id;
  return jsonb_build_object('item', jsonb_build_object(
      'id', r.id, 'tombo', r.dados->>'tombo', 'nome', r.dados->>'nome', 'categoria', r.dados->>'categoria',
      'marca', r.dados->>'marca', 'modelo', r.dados->>'modelo', 'numero_serie', r.dados->>'numero_serie',
      'local', r.dados->>'local', 'estado', r.dados->>'estado', 'situacao', r.dados->>'situacao',
      'quantidade', coalesce((r.dados->>'quantidade')::int, 1), 'emprestavel', coalesce((r.dados->>'emprestavel')::boolean, false),
      'fotos', coalesce(r.dados->'fotos', '[]'::jsonb)),
    'emprestimos', v_emp);
end $$;

-- Alunos ativos, para escolher quem pega o bem emprestado
create or replace function public.app_patrimonio_alunos() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  return jsonb_build_object('alunos', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.dados->>'nome', 'matricula', a.dados->>'matricula') order by a.dados->>'nome')
           from registros a where a.colecao = 'alunos' and a.dados->>'status' = 'ativo'), '[]'::jsonb));
end $$;

-- Cadastrar um bem novo (mesmo formato de tombo do ICM: ICM-PAT-0001…)
create or replace function public.app_patrimonio_cadastrar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_nome text := left(trim(coalesce(p->>'nome', '')), 120); v_qtd int := coalesce((p->>'quantidade')::int, 1);
  v_seq int; v_tombo text; v_id text := gen_random_uuid()::text;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  if length(v_nome) < 2 then return jsonb_build_object('erro', 'Informe o nome do bem.'); end if;
  if v_qtd < 1 then return jsonb_build_object('erro', 'A quantidade deve ser 1 ou mais.'); end if;
  select coalesce(max(substring(dados->>'tombo' from '([0-9]+)$')::int), 0) + 1 into v_seq from registros where colecao = 'patrimonio';
  v_tombo := 'ICM-PAT-' || lpad(v_seq::text, 4, '0');
  insert into registros (colecao, id, dados) values ('patrimonio', v_id, jsonb_build_object(
    'tombo', v_tombo, 'nome', v_nome, 'categoria', coalesce(p->>'categoria', 'outro'), 'quantidade', v_qtd,
    'marca', left(coalesce(p->>'marca', ''), 80), 'modelo', left(coalesce(p->>'modelo', ''), 80),
    'numero_serie', left(coalesce(p->>'numero_serie', ''), 80), 'local', left(coalesce(p->>'local', ''), 120),
    'estado', coalesce(p->>'estado', 'bom'), 'situacao', 'ativo',
    'emprestavel', coalesce((p->>'emprestavel')::boolean, false), 'observacoes', left(coalesce(p->>'observacoes', ''), 500),
    'fotos', '[]'::jsonb,
    'historico', jsonb_build_array(jsonb_build_object('data', current_date::text, 'tipo', 'entrada',
                 'descricao', 'Cadastro pelo App da equipe', 'usuario', public.app_nome_equipe()))));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, public.app_nome_equipe(), 'criar_patrimonio_app', 'patrimonio', v_id, v_tombo || ' — ' || v_nome);
  return jsonb_build_object('ok', true, 'id', v_id, 'tombo', v_tombo);
end $$;

-- Emprestar: a regra é a mesma do ICM (bem liberado, disponível, aluno ou terceiro com documento)
create or replace function public.app_patrimonio_emprestar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare it registros; v_qtd int := coalesce((p->>'quantidade')::int, 1); v_disp int; v_tipo text := coalesce(p->>'tipo', 'terceiro');
  v_saida text := coalesce(p->>'data_saida', current_date::text); v_prev text := p->>'previsao'; v_ano text; v_seq int; v_num text;
  v_emp_id text := gen_random_uuid()::text; v_terceiro jsonb := null; v_aluno text := null; v_emprestados int;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  select * into it from registros where colecao = 'patrimonio' and id = p->>'item_id';
  if it.id is null then return jsonb_build_object('erro', 'Selecione o bem.'); end if;
  if coalesce((it.dados->>'emprestavel')::boolean, false) is false then return jsonb_build_object('erro', 'Este bem não está liberado para empréstimo.'); end if;
  if it.dados->>'situacao' <> 'ativo' then return jsonb_build_object('erro', 'Bem em manutenção ou baixado.'); end if;
  select coalesce(sum((e.dados->>'quantidade')::int), 0) into v_emprestados from registros e
    where e.colecao = 'emprestimos' and e.dados->>'item_id' = it.id and e.dados->>'status' = 'ativo';
  v_disp := coalesce((it.dados->>'quantidade')::int, 1) - v_emprestados;
  if v_qtd < 1 or v_qtd > v_disp then return jsonb_build_object('erro', 'Disponível: ' || v_disp || ' unidade(s).'); end if;
  if v_prev is null or v_prev = '' then return jsonb_build_object('erro', 'Informe a data prevista de devolução.'); end if;
  if v_prev < v_saida then return jsonb_build_object('erro', 'A devolução não pode ser antes da saída.'); end if;
  if v_tipo = 'aluno' then
    v_aluno := p->>'aluno_id';
    if not exists (select 1 from registros a where a.colecao = 'alunos' and a.id = v_aluno and a.dados->>'status' = 'ativo') then
      return jsonb_build_object('erro', 'Selecione o aluno.');
    end if;
  else
    v_tipo := 'terceiro';
    if length(trim(coalesce(p->'terceiro'->>'nome', ''))) < 2 or length(trim(coalesce(p->'terceiro'->>'documento', ''))) < 5 then
      return jsonb_build_object('erro', 'Informe nome e documento (CPF/CNPJ) de quem vai pegar.');
    end if;
    v_terceiro := jsonb_build_object('nome', left(trim(p->'terceiro'->>'nome'), 120), 'documento', left(trim(p->'terceiro'->>'documento'), 30),
                   'telefone', left(coalesce(p->'terceiro'->>'telefone', ''), 30));
  end if;
  v_ano := substring(v_saida from 1 for 4);
  select count(*) + 1 into v_seq from registros where colecao = 'emprestimos' and dados->>'numero' like 'EMP-' || v_ano || '-%';
  v_num := 'EMP-' || v_ano || '-' || lpad(v_seq::text, 4, '0');
  insert into registros (colecao, id, dados) values ('emprestimos', v_emp_id, jsonb_build_object(
    'numero', v_num, 'item_id', it.id, 'quantidade', v_qtd, 'tipo_tomador', v_tipo, 'aluno_id', v_aluno, 'terceiro', v_terceiro,
    'colaborador_id', null, 'status', 'ativo', 'data_saida', v_saida, 'previsao_devolucao', v_prev,
    'estado_saida', coalesce(p->>'estado_saida', 'bom'), 'finalidade', left(coalesce(p->>'finalidade', ''), 200),
    'entregue_por', auth.uid()::text, 'data_devolucao', null, 'termo_assinado', false));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, public.app_nome_equipe(), 'emprestar_patrimonio_app', 'emprestimos', v_emp_id, v_num || ': ' || v_qtd || 'x ' || (it.dados->>'nome'));
  return jsonb_build_object('ok', true, 'numero', v_num);
end $$;

-- Receber a devolução (ruim, inservível ou extraviado entram no histórico do bem; extraviado baixa a quantidade)
create or replace function public.app_patrimonio_receber(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e registros; it registros; v_estado text := coalesce(p->>'estado_devolucao', 'bom'); v_data text := coalesce(p->>'data_devolucao', current_date::text);
  v_status text; v_obs text := left(coalesce(p->>'obs', ''), 300); v_hist jsonb; v_qtd int;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  if v_estado not in ('bom', 'ruim', 'inservivel', 'extraviado') then return jsonb_build_object('erro', 'Estado de devolução inválido.'); end if;
  select * into e from registros where colecao = 'emprestimos' and id = p->>'emprestimo_id';
  if e.id is null then return jsonb_build_object('erro', 'Empréstimo não encontrado.'); end if;
  if e.dados->>'status' <> 'ativo' then return jsonb_build_object('erro', 'Este empréstimo já foi encerrado.'); end if;
  if v_data < (e.dados->>'data_saida') then return jsonb_build_object('erro', 'Data de devolução anterior à saída.'); end if;
  v_status := case when v_estado = 'extraviado' then 'extraviado' else 'devolvido' end;
  update registros set dados = dados || jsonb_build_object('status', v_status, 'data_devolucao', v_data,
      'estado_devolucao', v_estado, 'obs_devolucao', v_obs, 'recebido_por', auth.uid()::text)
    where colecao = 'emprestimos' and id = e.id;
  if v_estado in ('ruim', 'inservivel', 'extraviado') then
    select * into it from registros where colecao = 'patrimonio' and id = e.dados->>'item_id';
    v_hist := coalesce(it.dados->'historico', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('data', v_data,
      'tipo', case when v_estado = 'extraviado' then 'extravio' else 'avaria' end,
      'descricao', (e.dados->>'numero') || ': ' || case when v_estado = 'extraviado' then (e.dados->>'quantidade') || ' unidade(s) não devolvida(s)' else 'devolvido com avaria' end || '. ' || v_obs,
      'usuario', public.app_nome_equipe()));
    if v_estado = 'extraviado' then
      v_qtd := greatest(0, coalesce((it.dados->>'quantidade')::int, 1) - (e.dados->>'quantidade')::int);
      update registros set dados = dados || jsonb_build_object('historico', v_hist, 'quantidade', v_qtd) where colecao = 'patrimonio' and id = it.id;
    else
      update registros set dados = dados || jsonb_build_object('historico', v_hist) where colecao = 'patrimonio' and id = it.id;
    end if;
  end if;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, public.app_nome_equipe(), 'devolver_patrimonio_app', 'emprestimos', e.id, (e.dados->>'numero') || ': ' || v_status || ' (' || v_estado || ')');
  return jsonb_build_object('ok', true);
end $$;

-- Foto do estado do bem, com legenda (a imagem chega já comprimida do App)
create or replace function public.app_patrimonio_foto(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare it registros; v_img text := p->>'imagem'; v_leg text := left(trim(coalesce(p->>'legenda', '')), 200); v_novo jsonb;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  select * into it from registros where colecao = 'patrimonio' and id = p->>'item_id';
  if it.id is null then return jsonb_build_object('erro', 'Bem não encontrado.'); end if;
  if v_img is null or v_img !~ '^data:image/(jpeg|png|webp);base64,' then return jsonb_build_object('erro', 'Envie uma foto em JPEG, PNG ou WEBP.'); end if;
  if length(v_img) > 900000 then return jsonb_build_object('erro', 'Foto muito grande. Tente de novo.'); end if;
  v_novo := jsonb_build_object('id', gen_random_uuid()::text, 'data', current_date::text, 'legenda', v_leg,
            'autor', public.app_nome_equipe(), 'imagem', v_img);
  update registros set dados = jsonb_set(dados, '{fotos}', coalesce(dados->'fotos', '[]'::jsonb) || jsonb_build_array(v_novo))
    where colecao = 'patrimonio' and id = it.id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, public.app_nome_equipe(), 'foto_patrimonio_app', 'patrimonio', it.id, (it.dados->>'tombo') || ' — ' || v_leg);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.app_eh_coordenacao() from public, anon;
revoke all on function public.app_nome_equipe() from public, anon;
grant execute on function public.app_patrimonio_lista() to authenticated;
grant execute on function public.app_patrimonio_detalhe(text) to authenticated;
grant execute on function public.app_patrimonio_alunos() to authenticated;
grant execute on function public.app_patrimonio_cadastrar(jsonb) to authenticated;
grant execute on function public.app_patrimonio_emprestar(jsonb) to authenticated;
grant execute on function public.app_patrimonio_receber(jsonb) to authenticated;
grant execute on function public.app_patrimonio_foto(jsonb) to authenticated;
notify pgrst, 'reload schema';
