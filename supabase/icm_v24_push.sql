-- ICM v24: notificações push (Web Push) para o app do Instituto.
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez sem erro.

-- Inscrições dos celulares. aluno_id vazio = aviso geral (todos que ativaram).
create table if not exists public.push_inscricoes (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  aluno_id text,
  criado_em timestamptz not null default now()
);
-- Sem policies: ninguém lê a tabela pelo navegador. Só funções security definer e a Edge Function (service role).
alter table public.push_inscricoes enable row level security;

-- App: guarda a inscrição. Com matrícula + código da família, a notificação vai só para esse aluno.
create or replace function public.app_push_inscrever(p_endpoint text, p_p256dh text, p_auth text, p_matricula text default null, p_codigo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id text := null;
begin
  if p_endpoint is null or p_p256dh is null or p_auth is null then
    return jsonb_build_object('erro', 'Inscrição inválida.');
  end if;
  if coalesce(p_matricula, '') <> '' then
    v_id := app_conferir_familia(p_matricula, coalesce(p_codigo, ''));
    if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
    if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  end if;
  insert into push_inscricoes (endpoint, p256dh, auth, aluno_id)
  values (p_endpoint, p_p256dh, p_auth, v_id)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, aluno_id = excluded.aluno_id;
  return jsonb_build_object('ok', true, 'aluno', v_id is not null);
end $$;

-- App: o celular deixou de aceitar avisos (ou desativou no app).
create or replace function public.app_push_cancelar(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_inscricoes where endpoint = p_endpoint;
$$;

grant execute on function public.app_push_inscrever(text, text, text, text, text) to anon, authenticated;
grant execute on function public.app_push_cancelar(text) to anon, authenticated;
notify pgrst, 'reload schema';
