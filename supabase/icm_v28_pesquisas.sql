-- ICM SISTEMA — Atualização 28: pesquisa rápida de satisfação (família responde no app; resultado no ICM)
-- A resposta é anônima para a equipe: o painel mostra nota e comentário, sem o nome do aluno.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

insert into public.acesso (colecao, ler, escrever) values
  ('pesquisas', '{admin,coordenacao,secretaria}', '{admin,coordenacao}'),
  ('respostas_pesquisa', '{admin,coordenacao,secretaria}', '{}')
on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;

-- Pesquisas abertas que este aluno ainda não respondeu
create or replace function public.app_pesquisas_abertas(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  return jsonb_build_object('itens', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'titulo', p.dados->>'titulo', 'pergunta', p.dados->>'pergunta') order by p.dados->>'criado_em' desc)
    from registros p
    where p.colecao = 'pesquisas' and p.dados->>'status' = 'aberta'
      and not exists (select 1 from registros r where r.colecao = 'respostas_pesquisa'
                      and r.dados->>'pesquisa_id' = p.id and r.dados->>'aluno_id' = v_id)), '[]'::jsonb));
end $$;

create or replace function public.app_pesquisa_responder(p_matricula text, p_codigo text, p_id text, p_aluno text, p_nota int, p_comentario text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_com text := left(trim(coalesce(p_comentario, '')), 500);
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if p_aluno is distinct from v_id then return jsonb_build_object('erro', 'Aluno não confere com a matrícula.'); end if;
  if p_nota is null or p_nota < 1 or p_nota > 5 then return jsonb_build_object('erro', 'Escolha uma nota de 1 a 5.'); end if;
  if not exists (select 1 from registros where colecao = 'pesquisas' and id = p_id and dados->>'status' = 'aberta') then
    return jsonb_build_object('erro', 'Esta pesquisa já foi encerrada.');
  end if;
  if exists (select 1 from registros where colecao = 'respostas_pesquisa' and dados->>'pesquisa_id' = p_id and dados->>'aluno_id' = v_id) then
    return jsonb_build_object('erro', 'Você já respondeu esta pesquisa.');
  end if;
  insert into registros (colecao, id, dados) values ('respostas_pesquisa', gen_random_uuid()::text,
    jsonb_build_object('pesquisa_id', p_id, 'aluno_id', v_id, 'nota', p_nota, 'comentario', v_com, 'criado_em', to_char(now(), 'YYYY-MM-DD HH24:MI')));
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.app_pesquisas_abertas(text, text) to anon, authenticated;
grant execute on function public.app_pesquisa_responder(text, text, text, text, int, text) to anon, authenticated;
notify pgrst, 'reload schema';
