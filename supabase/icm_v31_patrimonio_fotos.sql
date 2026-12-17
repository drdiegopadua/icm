-- ICM SISTEMA — Atualização 31: fotos do patrimônio iguais no App e no ICM
-- Antes: o App gravava a foto inteira no campo "imagem" e o ICM lia "src" (com o arquivo no Storage).
-- Agora: o App envia a foto ao Storage (bucket "arquivos", pasta patrimonio/<id do bem>/)
-- e grava só a referência "sb:patrimonio/<id>/<arquivo>" no campo "src", como o ICM faz.
-- Rode este arquivo uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).

-- Foto do estado do bem, com legenda e unidade opcional (para bens com quantidade maior que 1)
create or replace function public.app_patrimonio_foto(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare it registros; v_src text := p->>'src'; v_leg text := left(trim(coalesce(p->>'legenda', '')), 200);
  v_uni int := nullif(p->>'unidade', '')::int; v_qtd int; v_novo jsonb;
begin
  if not public.app_eh_coordenacao() then return jsonb_build_object('erro', 'Acesso restrito à coordenação.'); end if;
  select * into it from registros where colecao = 'patrimonio' and id = p->>'item_id';
  if it.id is null then return jsonb_build_object('erro', 'Bem não encontrado.'); end if;
  -- A referência tem de apontar para a pasta deste bem no Storage
  if v_src is null
     or left(v_src, length('sb:patrimonio/' || it.id || '/')) <> 'sb:patrimonio/' || it.id || '/'
     or substr(v_src, length('sb:patrimonio/' || it.id || '/') + 1) !~ '^[a-zA-Z0-9_-]+\.(jpg|png|webp)$' then
    return jsonb_build_object('erro', 'Foto inválida. Tente enviar de novo.');
  end if;
  v_qtd := coalesce((it.dados->>'quantidade')::int, 1);
  if v_uni is not null and (v_uni < 1 or v_uni > v_qtd) then return jsonb_build_object('erro', 'Unidade inválida.'); end if;
  v_novo := jsonb_build_object('id', 'fot_' || replace(gen_random_uuid()::text, '-', ''), 'data', current_date::text,
            'unidade', v_uni, 'legenda', v_leg, 'autor', public.app_nome_equipe(), 'src', v_src);
  update registros set dados = jsonb_set(dados, '{fotos}', coalesce(dados->'fotos', '[]'::jsonb) || jsonb_build_array(v_novo))
    where colecao = 'patrimonio' and id = it.id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values (auth.uid()::text, public.app_nome_equipe(), 'foto_patrimonio_app', 'patrimonio', it.id, (it.dados->>'tombo') || ' — ' || coalesce(nullif(v_leg, ''), 'foto'));
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.app_patrimonio_foto(jsonb) to authenticated;

-- Fotos já enviadas pelo App antes desta correção: o campo "imagem" passa a se chamar "src"
update registros r set dados = jsonb_set(r.dados, '{fotos}', (
    select coalesce(jsonb_agg(case when f ? 'imagem' and not f ? 'src'
                                   then (f - 'imagem') || jsonb_build_object('src', f->'imagem')
                                   else f end), '[]'::jsonb)
    from jsonb_array_elements(r.dados->'fotos') f))
where r.colecao = 'patrimonio'
  and jsonb_typeof(r.dados->'fotos') = 'array'
  and exists (select 1 from jsonb_array_elements(r.dados->'fotos') f where f ? 'imagem');

notify pgrst, 'reload schema';
