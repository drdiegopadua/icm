-- ICM SISTEMA — Atualização 25: serviços da família no App do Instituto
-- 1) Ouvidoria com número de protocolo (a família acompanha o andamento)
-- 2) Autorizações digitais (uso de imagem, viagem, saídas) assinadas pela família
-- 3) Declaração de matrícula para salvar em PDF
-- 4) Empréstimos de instrumento (status para a família)
-- Todas usam matrícula + código de acesso, a mesma conferência do app_faltas.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

-- Quem pode ver e gravar estas coleções no ICM
insert into public.acesso (colecao, ler, escrever) values
  ('ouvidoria', '{admin,coordenacao,secretaria}', '{admin,coordenacao,secretaria}'),
  ('autorizacoes', '{admin,coordenacao,secretaria}', '{admin,coordenacao,secretaria}')
on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;

-- ===== 1) OUVIDORIA =====
create or replace function public.app_ouvidoria_enviar(p_tipo text, p_mensagem text, p_identificado boolean default false,
                                                      p_nome text default null, p_contato text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_msg text := trim(coalesce(p_mensagem, '')); v_proto text; v_id text := gen_random_uuid()::text; v_ident boolean := coalesce(p_identificado, false);
begin
  if p_tipo not in ('Elogio', 'Sugestão', 'Dúvida', 'Reclamação') then return jsonb_build_object('erro', 'Escolha o tipo de mensagem.'); end if;
  if length(v_msg) < 10 then return jsonb_build_object('erro', 'Escreva uma mensagem com pelo menos 10 caracteres.'); end if;
  if length(v_msg) > 2000 then return jsonb_build_object('erro', 'A mensagem está muito longa (máximo 2000 caracteres).'); end if;
  v_proto := 'OUV-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into registros (colecao, id, dados) values ('ouvidoria', v_id, jsonb_build_object(
    'protocolo', v_proto, 'tipo', p_tipo, 'mensagem', v_msg, 'status', 'recebida', 'identificado', v_ident,
    'nome', case when v_ident then left(trim(coalesce(p_nome, '')), 120) end,
    'contato', case when v_ident then left(trim(coalesce(p_contato, '')), 120) end,
    'criado_em', to_char(now(), 'YYYY-MM-DD HH24:MI'), 'atualizado_em', to_char(now(), 'YYYY-MM-DD HH24:MI')));
  return jsonb_build_object('ok', true, 'protocolo', v_proto);
end $$;

create or replace function public.app_ouvidoria_consultar(p_protocolo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r registros;
begin
  select * into r from registros where colecao = 'ouvidoria' and dados->>'protocolo' = upper(trim(coalesce(p_protocolo, ''))) limit 1;
  if r.id is null then return jsonb_build_object('erro', 'Protocolo não encontrado. Confira o número.'); end if;
  return jsonb_build_object('protocolo', r.dados->>'protocolo', 'tipo', r.dados->>'tipo', 'status', r.dados->>'status',
    'criado_em', r.dados->>'criado_em', 'atualizado_em', r.dados->>'atualizado_em', 'resposta', r.dados->>'resposta');
end $$;

-- ===== 2) AUTORIZAÇÕES =====
-- Registro: colecao 'autorizacoes', dados: aluno_id, titulo, tipo, texto, prazo, status ('pendente' | 'assinada'),
-- assinada_por, assinada_em. A equipe cria pelo ICM; a família responde pelo app.
create or replace function public.app_autorizacoes(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  return jsonb_build_object('itens', coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'titulo', r.dados->>'titulo', 'tipo', r.dados->>'tipo', 'texto', r.dados->>'texto',
      'prazo', r.dados->>'prazo', 'status', r.dados->>'status', 'assinada_por', r.dados->>'assinada_por', 'assinada_em', r.dados->>'assinada_em')
      order by r.dados->>'criado_em' desc)
    from registros r where r.colecao = 'autorizacoes' and r.dados->>'aluno_id' = v_id), '[]'::jsonb));
end $$;

create or replace function public.app_autorizar(p_matricula text, p_codigo text, p_id text, p_nome text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_nome text := trim(coalesce(p_nome, '')); r registros; v_aluno text;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if length(v_nome) < 5 then return jsonb_build_object('erro', 'Digite o nome completo de quem está autorizando.'); end if;
  select * into r from registros where colecao = 'autorizacoes' and id = p_id and dados->>'aluno_id' = v_id;
  if r.id is null then return jsonb_build_object('erro', 'Autorização não encontrada.'); end if;
  if r.dados->>'status' = 'assinada' then return jsonb_build_object('erro', 'Esta autorização já foi respondida.'); end if;
  update registros set dados = dados || jsonb_build_object('status', 'assinada', 'assinada_por', left(v_nome, 120),
      'assinada_em', to_char(now(), 'YYYY-MM-DD HH24:MI'))
    where colecao = 'autorizacoes' and id = p_id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família (app)', 'autorizacao_assinada_app', 'autorizacoes', p_id,
            'Autorização "' || coalesce(r.dados->>'titulo', '') || '" assinada por ' || left(v_nome, 120));
  return jsonb_build_object('ok', true);
end $$;

-- ===== 3) DECLARAÇÃO DE MATRÍCULA (para salvar em PDF no app) =====
create or replace function public.app_declaracao(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); al registros; m record; t registros; p registros;
  out jsonb := '[]'::jsonb; np int; nf int; nj int; nt int;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  select * into al from registros where colecao = 'alunos' and id = v_id;
  for m in select * from registros where colecao = 'matriculas' and dados->>'aluno_id' = v_id and dados->>'status' = 'ativo' loop
    select * into t from registros where colecao = 'turmas' and id = m.dados->>'turma_id';
    if t.id is null then continue; end if;
    select * into p from registros where colecao = 'projetos' and id = t.dados->>'projeto_id';
    select count(*) filter (where a.dados->'presencas'->>v_id = 'P'),
           count(*) filter (where a.dados->'presencas'->>v_id = 'F'),
           count(*) filter (where a.dados->'presencas'->>v_id = 'J'),
           count(*)
      into np, nf, nj, nt
      from registros a
      where a.colecao = 'aulas' and a.dados->>'turma_id' = t.id and a.dados->>'status' = 'realizada' and a.dados->'presencas' ? v_id;
    out := out || jsonb_build_object('turma', t.dados->>'nome', 'projeto', coalesce(p.dados->>'nome', '—'),
      'dias', coalesce(t.dados->'dias', '[]'::jsonb), 'inicio', t.dados->>'inicio', 'fim', t.dados->>'fim',
      'entrada', m.dados->>'entrada', 'presencas', np, 'faltas', nf, 'justificadas', nj, 'aulas', nt);
  end loop;
  if jsonb_array_length(out) = 0 then return jsonb_build_object('erro', 'O aluno não está matriculado em nenhuma turma ativa.'); end if;
  return jsonb_build_object('aluno', jsonb_build_object('nome', al.dados->>'nome', 'nascimento', al.dados->>'nascimento', 'matricula', al.dados->>'matricula'),
    'turmas', out, 'emitido_em', to_char(now(), 'DD/MM/YYYY'));
end $$;

-- ===== 4) EMPRÉSTIMOS DE INSTRUMENTO =====
create or replace function public.app_emprestimos(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  return jsonb_build_object('itens', coalesce((
    select jsonb_agg(jsonb_build_object('numero', e.dados->>'numero', 'item', coalesce(pt.dados->>'nome', 'Instrumento'),
      'quantidade', e.dados->>'quantidade', 'data_saida', e.dados->>'data_saida', 'data_devolucao', e.dados->>'data_devolucao',
      'status', e.dados->>'status') order by e.dados->>'data_saida' desc)
    from registros e left join registros pt on pt.colecao = 'patrimonio' and pt.id = e.dados->>'item_id'
    where e.colecao = 'emprestimos' and e.dados->>'aluno_id' = v_id), '[]'::jsonb));
end $$;

grant execute on function public.app_ouvidoria_enviar(text, text, boolean, text, text) to anon, authenticated;
grant execute on function public.app_ouvidoria_consultar(text) to anon, authenticated;
grant execute on function public.app_autorizacoes(text, text) to anon, authenticated;
grant execute on function public.app_autorizar(text, text, text, text) to anon, authenticated;
grant execute on function public.app_declaracao(text, text) to anon, authenticated;
grant execute on function public.app_emprestimos(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
