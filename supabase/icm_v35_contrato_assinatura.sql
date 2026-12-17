-- =====================================================================
-- ICM SISTEMA — Atualização 35: contrato do professor assinado pelo celular
-- (rodar UMA vez no SQL Editor; pode rodar de novo sem problema)
--
-- A direção gera o contrato (Equipe → colaborador → Gerar contrato), confere os campos
-- e envia um link. O professor lê, informa nome e CPF e assina com o dedo, como as famílias.
--   • Os pedidos ficam na coleção "contratos_assinatura", que só a direção (admin) lê e grava:
--     o contrato tem remuneração e dados bancários.
--   • O texto é guardado no envio. O banco confere o código (SHA-256) do texto na hora de
--     assinar: se o texto não for exatamente o enviado, a assinatura é recusada.
--   • O link (token) só mostra o contrato enquanto está pendente.
-- =====================================================================

insert into public.acesso (colecao, ler, escrever) values ('contratos_assinatura', '{admin}', '{admin}')
  on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;

-- Página pública de assinatura: lê o pedido pelo link
create or replace function public.contrato_por_token(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s registros; e registros;
begin
  if length(coalesce(p_token, '')) < 20 then return null; end if;
  select * into s from registros where colecao = 'contratos_assinatura' and dados->>'token' = p_token;
  if not found then return null; end if;
  select * into e from registros where colecao = 'equipe' and id = s.dados->>'equipe_id';
  return jsonb_build_object(
    'id', s.id, 'tipo', 'contrato_equipe', 'status', s.dados->>'status', 'titulo', s.dados->>'titulo',
    'solicitado_em', s.dados->>'solicitado_em', 'assinado_em', s.dados->>'assinado_em',
    'nome', coalesce(e.dados->>'nome', ''),
    'doc', case when s.dados->>'status' = 'pendente' then s.dados->>'doc_pendente' else null end);
end $$;

-- Assinar (ou recusar) o contrato
create or replace function public.responder_contrato(p_token text, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare s registros; h text;
begin
  select * into s from registros where colecao = 'contratos_assinatura' and dados->>'token' = p_token for update;
  if not found or s.dados->>'status' <> 'pendente' then raise exception 'Documento indisponível'; end if;
  if p->>'status' = 'assinado' then
    if length(coalesce(p->>'signatario_nome', '')) < 5 or length(regexp_replace(coalesce(p->>'signatario_cpf', ''), '\D', '', 'g')) <> 11
       or length(coalesce(p->>'assinatura_img', '')) < 100 then raise exception 'Dados da assinatura incompletos'; end if;
    h := encode(sha256(convert_to(coalesce(s.dados->>'doc_pendente', ''), 'UTF8')), 'hex');
    if coalesce(p->>'doc_hash', '') <> h then raise exception 'O texto do contrato não confere. Abra o link de novo.'; end if;
    update registros set dados = dados || jsonb_build_object('status', 'assinado', 'assinado_em', now(),
      'signatario_nome', p->>'signatario_nome', 'signatario_cpf', regexp_replace(p->>'signatario_cpf', '\D', '', 'g'),
      'assinatura_img', p->>'assinatura_img', 'doc_hash', h, 'doc_html', s.dados->>'doc_pendente', 'user_agent', left(p->>'user_agent', 200))
      where colecao = 'contratos_assinatura' and id = s.id;
    update registros set dados = dados || jsonb_build_object('contrato_assinado_em', current_date, 'contrato_assinatura_id', s.id)
      where colecao = 'equipe' and id = s.dados->>'equipe_id';
  else
    update registros set dados = dados || jsonb_build_object('status', 'recusado', 'recusado_em', now(), 'motivo_recusa', left(coalesce(p->>'motivo', ''), 300))
      where colecao = 'contratos_assinatura' and id = s.id;
  end if;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('colaborador', coalesce(p->>'signatario_nome', 'Colaborador'), coalesce(p->>'status', 'recusado'), 'contratos_assinatura', s.id, coalesce(s.dados->>'titulo', 'Contrato'));
  return true;
end $$;

grant execute on function public.contrato_por_token(text), public.responder_contrato(text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
