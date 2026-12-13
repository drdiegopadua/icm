-- ICM SISTEMA — Atualização 28: a família responde às pesquisas de satisfação pelo App
-- Usa a mesma pesquisa que já existe no ICM (coleção 'pesquisas'). A resposta é anônima:
-- entra em 'respostas' da pesquisa, sem o nome do aluno. Para não repetir a resposta,
-- guarda-se só um código (hash) de pesquisa + aluno, sem o número da matrícula.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

create table if not exists public.pesquisa_participacoes (
  pesquisa_id text not null, participante text not null, criado_em timestamptz not null default now(),
  primary key (pesquisa_id, participante)
);
alter table public.pesquisa_participacoes enable row level security;   -- sem política: só as funções acessam

-- Pesquisas abertas para famílias e alunos, dentro do período, que este aluno ainda não respondeu
create or replace function public.app_pesquisas_abertas(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_itens jsonb;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'titulo', p.dados->>'titulo', 'perguntas', p.dados->'perguntas')
           order by p.dados->>'inicio' desc), '[]'::jsonb) into v_itens
  from registros p
  where p.colecao = 'pesquisas' and p.dados->>'status' = 'aberta' and p.dados->>'publico' in ('familias', 'alunos')
    and coalesce(p.dados->>'inicio', '') <= current_date::text
    and (coalesce(p.dados->>'fim', '') = '' or p.dados->>'fim' >= current_date::text)
    and not exists (select 1 from pesquisa_participacoes pp
                    where pp.pesquisa_id = p.id
                      and pp.participante = encode(extensions.digest(p.id || '|' || v_id, 'sha256'), 'hex'));
  return jsonb_build_object('itens', v_itens);
end $$;

-- Grava a resposta anônima. Confere cada pergunta: nps 0–10, escala 1–5, sim_nao sim/não, texto livre opcional.
create or replace function public.app_pesquisa_responder(p_matricula text, p_codigo text, p_id text, p_aluno text, p_valores jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); r registros; q jsonb; v_qid text; v_tipo text; v_val jsonb;
  v_out jsonb := '{}'::jsonb; v_hash text;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if p_aluno is distinct from v_id then return jsonb_build_object('erro', 'Aluno não confere com a matrícula.'); end if;
  select * into r from registros where colecao = 'pesquisas' and id = p_id;
  if r.id is null or r.dados->>'status' <> 'aberta' or r.dados->>'publico' not in ('familias', 'alunos')
     or coalesce(r.dados->>'inicio', '') > current_date::text
     or (coalesce(r.dados->>'fim', '') <> '' and r.dados->>'fim' < current_date::text) then
    return jsonb_build_object('erro', 'Esta pesquisa não está aberta.');
  end if;
  for q in select * from jsonb_array_elements(coalesce(r.dados->'perguntas', '[]'::jsonb)) loop
    v_qid := q->>'id'; v_tipo := q->>'tipo'; v_val := p_valores->v_qid;
    if v_tipo = 'texto' then
      if v_val is not null and jsonb_typeof(v_val) = 'string' and length(trim(v_val #>> '{}')) > 0 then
        v_out := v_out || jsonb_build_object(v_qid, left(trim(v_val #>> '{}'), 500));
      end if;
    elsif v_tipo in ('nps', 'escala') then
      if v_val is null or jsonb_typeof(v_val) <> 'number' then return jsonb_build_object('erro', 'Responda todas as perguntas.'); end if;
      if (v_tipo = 'nps' and (v_val::text::numeric < 0 or v_val::text::numeric > 10))
         or (v_tipo = 'escala' and (v_val::text::numeric < 1 or v_val::text::numeric > 5)) then
        return jsonb_build_object('erro', 'Uma das notas está fora da escala.');
      end if;
      v_out := v_out || jsonb_build_object(v_qid, v_val::text::numeric);
    elsif v_tipo = 'sim_nao' then
      if v_val is null or v_val not in ('"sim"', '"nao"') then return jsonb_build_object('erro', 'Responda todas as perguntas.'); end if;
      v_out := v_out || jsonb_build_object(v_qid, v_val #>> '{}');
    end if;
  end loop;

  v_hash := encode(extensions.digest(p_id || '|' || v_id, 'sha256'), 'hex');
  begin
    insert into pesquisa_participacoes (pesquisa_id, participante) values (p_id, v_hash);
  exception when unique_violation then
    return jsonb_build_object('erro', 'Você já respondeu esta pesquisa.');
  end;
  update registros set dados = jsonb_set(dados, '{respostas}',
      coalesce(dados->'respostas', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'id', gen_random_uuid()::text, 'data', current_date::text, 'valores', v_out)))
    where colecao = 'pesquisas' and id = p_id;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.app_pesquisas_abertas(text, text) to anon, authenticated;
grant execute on function public.app_pesquisa_responder(text, text, text, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
