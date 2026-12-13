-- ICM SISTEMA — Atualização 26: a família escolhe (e troca) o ponto de embarque da van pelo App
-- Usa matrícula + código, a mesma conferência dos outros serviços da família.
-- Rode este arquivo uma vez no SQL Editor do Supabase.

create or replace function public.app_atualizar_ponto_van(p_matricula text, p_codigo text, p_ponto text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); v_ponto text := trim(coalesce(p_ponto, '')); r registros;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  if length(v_ponto) < 2 or length(v_ponto) > 60 then return jsonb_build_object('erro', 'Escolha um ponto de embarque.'); end if;
  select * into r from registros where colecao = 'alunos' and id = v_id;
  if r.id is null then return jsonb_build_object('erro', 'Aluno não encontrado.'); end if;
  if coalesce((r.dados->'van'->>'usa')::boolean, false) = false then
    return jsonb_build_object('erro', 'Este aluno não usa a van.');
  end if;
  update registros set dados = jsonb_set(dados, '{van,ponto}', to_jsonb(v_ponto))
    where colecao = 'alunos' and id = v_id;
  insert into auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, resumo)
    values ('familia', 'Família (app)', 'ponto_van_app', 'alunos', v_id,
            'Ponto da van alterado para "' || v_ponto || '" (era "' || coalesce(r.dados->'van'->>'ponto', '') || '")');
  return jsonb_build_object('ok', true, 'ponto', v_ponto);
end $$;

grant execute on function public.app_atualizar_ponto_van(text, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
