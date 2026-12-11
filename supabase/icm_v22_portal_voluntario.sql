-- =====================================================================
-- ICM SISTEMA — Atualização 22: Portal do Voluntário (#/voluntario)
-- (rodar UMA vez no SQL Editor do Supabase; pode rodar de novo sem problema)
--   • Nova coleção "escalas" (turnos de voluntariado): a equipe lê, coordenação/admin editam.
--   • Funções públicas e seguras para o portal. Elas conferem celular/e-mail + código de acesso
--     e devolvem só os dados do próprio voluntário. O código não fica salvo: a ficha guarda
--     apenas o hash (acesso_portal.hash = sha256('n4a-vol:' + CÓDIGO)).
--   • A inscrição pública entra como "candidato" e só vale depois que a coordenação aprova.
-- =====================================================================

insert into public.acesso (colecao, ler, escrever) values
  ('escalas', '{admin,coordenacao,secretaria,professor}', '{admin,coordenacao}')
on conflict (colecao) do nothing;

-- Acha o voluntário pelo contato + código (uso interno das funções abaixo)
create or replace function public._voluntario_por_acesso(p_contato text, p_codigo text) returns registros
language plpgsql stable security definer set search_path = public as $$
declare v registros; c text := lower(trim(coalesce(p_contato, ''))); d text := regexp_replace(coalesce(p_contato, ''), '\D', '', 'g');
  h text := encode(extensions.digest('n4a-vol:' || upper(trim(coalesce(p_codigo, ''))), 'sha256'), 'hex');
begin
  select * into v from registros r
   where r.colecao = 'voluntarios' and coalesce(r.dados->>'status', '') <> 'inativo'
     and r.dados->'acesso_portal'->>'hash' = h
     and ((position('@' in c) > 0 and lower(r.dados->>'email') = c)
       or (length(d) >= 10 and right(regexp_replace(coalesce(r.dados->>'telefone', ''), '\D', '', 'g'), 10) = right(d, 10)))
   limit 1;
  if v.id is null then raise exception 'Contato ou código inválidos.'; end if;
  return v;
end $$;
revoke all on function public._voluntario_por_acesso(text, text) from public, anon, authenticated;

-- O que o portal mostra
create or replace function public.voluntario_dados(p_contato text, p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v registros := public._voluntario_por_acesso(p_contato, p_codigo); hoje text := to_char(current_date, 'YYYY-MM-DD');
begin
  return jsonb_build_object(
    'voluntario', jsonb_build_object('id', v.id, 'nome', v.dados->>'nome', 'area', coalesce(v.dados->>'area', ''), 'status', v.dados->>'status',
      'termo_assinado', coalesce((v.dados->>'termo_assinado')::boolean, false),
      'horas', coalesce((select jsonb_agg(h order by h->>'data') from (select h from jsonb_array_elements(coalesce(v.dados->'horas', '[]'::jsonb)) h order by h->>'data' desc limit 30) x), '[]'::jsonb),
      'total', coalesce((select sum((h->>'horas')::numeric) from jsonb_array_elements(coalesce(v.dados->'horas', '[]'::jsonb)) h where coalesce(h->>'status', '') <> 'pendente'), 0)),
    'escalas', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'data', e.dados->>'data', 'inicio', e.dados->>'inicio', 'fim', e.dados->>'fim',
        'atividade', e.dados->>'atividade', 'local', coalesce(e.dados->>'local', ''), 'vagas', coalesce((e.dados->>'vagas')::int, 0),
        'ocupadas', jsonb_array_length(coalesce(e.dados->'inscritos', '[]'::jsonb)), 'minha', coalesce(e.dados->'inscritos', '[]'::jsonb) ? v.id)
        order by e.dados->>'data', e.dados->>'inicio')
      from registros e where e.colecao = 'escalas' and e.dados->>'data' >= hoje and coalesce(e.dados->>'status', '') <> 'cancelada'), '[]'::jsonb),
    'certificados', coalesce((select jsonb_agg(c.dados || jsonb_build_object('id', c.id))
      from registros c where c.colecao = 'certificados' and c.dados->>'destinatario_tipo' = 'voluntario' and c.dados->>'destinatario_id' = v.id and c.dados->>'status' = 'valido'), '[]'::jsonb));
end $$;

-- "Quero ser voluntário": entra como candidato (a coordenação aprova e envia o código)
create or replace function public.voluntario_inscrever(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nome text := trim(coalesce(p->>'nome', '')); tel text := regexp_replace(coalesce(p->>'telefone', ''), '\D', '', 'g'); novo text := 'vol_' || encode(extensions.gen_random_bytes(8), 'hex');
begin
  if array_length(regexp_split_to_array(nome, '\s+'), 1) < 2 or length(nome) > 120 then raise exception 'Escreva nome e sobrenome.'; end if;
  if length(tel) < 10 or length(tel) > 13 then raise exception 'Informe um celular com DDD.'; end if;
  -- freio contra robôs: no máximo 20 inscrições por hora e 1 por celular em aberto
  if (select count(*) from registros where colecao = 'voluntarios' and dados->>'origem' = 'portal' and (dados->>'criado_em')::timestamptz > now() - interval '1 hour') >= 20 then
    raise exception 'Muitas inscrições agora. Tente de novo mais tarde.'; end if;
  if exists (select 1 from registros where colecao = 'voluntarios' and dados->>'status' = 'candidato' and right(regexp_replace(coalesce(dados->>'telefone', ''), '\D', '', 'g'), 10) = right(tel, 10)) then
    raise exception 'Já recebemos uma inscrição com este celular. A coordenação vai entrar em contato.'; end if;
  insert into registros (colecao, id, dados) values ('voluntarios', novo, jsonb_build_object(
    'nome', nome, 'telefone', left(p->>'telefone', 20), 'email', left(coalesce(p->>'email', ''), 120), 'area', left(coalesce(p->>'area', ''), 120),
    'disponibilidade', left(coalesce(p->>'disponibilidade', ''), 120), 'profissao', left(coalesce(p->>'profissao', ''), 120), 'motivacao', left(coalesce(p->>'motivacao', ''), 500),
    'cpf', '', 'nascimento', '', 'endereco', '', 'inicio', '', 'fim', '', 'status', 'candidato', 'origem', 'portal', 'horas', '[]'::jsonb, 'termo_assinado', false, 'criado_em', now()));
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo) values ('voluntario', nome, 'inscricao_portal', 'voluntarios', novo, 'Inscrição pelo portal do voluntário');
  return jsonb_build_object('ok', true);
end $$;

-- Entrar ou sair de um turno da escala
create or replace function public.voluntario_escala(p_contato text, p_codigo text, p_escala_id text, p_entrar boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v registros := public._voluntario_por_acesso(p_contato, p_codigo); e registros; lista jsonb;
begin
  if v.dados->>'status' <> 'ativo' then raise exception 'Sua inscrição ainda está em análise pela coordenação.'; end if;
  select * into e from registros where colecao = 'escalas' and id = p_escala_id for update;
  if e.id is null or e.dados->>'data' < to_char(current_date, 'YYYY-MM-DD') then raise exception 'Turno não encontrado.'; end if;
  select coalesce(jsonb_agg(x), '[]'::jsonb) into lista from jsonb_array_elements_text(coalesce(e.dados->'inscritos', '[]'::jsonb)) x where x <> v.id;
  if p_entrar then
    if jsonb_array_length(lista) >= coalesce((e.dados->>'vagas')::int, 0) then raise exception 'Esse turno já está completo.'; end if;
    lista := lista || to_jsonb(v.id);
  end if;
  update registros set dados = dados || jsonb_build_object('inscritos', lista) where colecao = 'escalas' and id = e.id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('voluntario', v.dados->>'nome', case when p_entrar then 'entrar_turno' else 'sair_turno' end, 'escalas', e.id, e.dados->>'atividade');
  return jsonb_build_object('ok', true);
end $$;

-- Lançar horas (ficam "pendente" até a coordenação aprovar)
create or replace function public.voluntario_horas(p_contato text, p_codigo text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v registros := public._voluntario_por_acesso(p_contato, p_codigo); n numeric := (p->>'horas')::numeric; ativ text := left(trim(coalesce(p->>'atividade', '')), 200);
begin
  if v.dados->>'status' <> 'ativo' then raise exception 'Sua inscrição ainda está em análise pela coordenação.'; end if;
  if p->>'data' is null or p->>'data' > to_char(current_date, 'YYYY-MM-DD') or p->>'data' < to_char(current_date - 90, 'YYYY-MM-DD') then raise exception 'Informe uma data dos últimos 90 dias.'; end if;
  if n is null or n <= 0 or n > 12 then raise exception 'Informe de 0,5 a 12 horas.'; end if;
  if length(ativ) < 3 then raise exception 'Conte o que você fez.'; end if;
  if (select count(*) from jsonb_array_elements(coalesce(v.dados->'horas', '[]'::jsonb)) h where h->>'status' = 'pendente') >= 20 then raise exception 'Você já tem 20 lançamentos aguardando aprovação.'; end if;
  update registros set dados = dados || jsonb_build_object('horas', coalesce(dados->'horas', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id', 'hv_' || encode(extensions.gen_random_bytes(6), 'hex'), 'data', p->>'data', 'horas', n, 'atividade', ativ, 'status', 'pendente', 'origem', 'portal')))
    where colecao = 'voluntarios' and id = v.id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo) values ('voluntario', v.dados->>'nome', 'lancar_horas_portal', 'voluntarios', v.id, n || 'h — ' || ativ);
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.voluntario_dados(text, text), public.voluntario_inscrever(jsonb), public.voluntario_escala(text, text, text, boolean), public.voluntario_horas(text, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
