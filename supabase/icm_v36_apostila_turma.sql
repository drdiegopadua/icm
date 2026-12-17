-- =====================================================================
-- ICM SISTEMA — Atualização 36: Apostila online da turma (estudar em casa)
-- (rodar UMA vez no SQL Editor; pode rodar de novo sem problema)
--
-- O professor monta, em cada turma, uma apostila com partituras e apostilas (PDF), músicas para
-- ensaiar (áudio), imagens, links (YouTube, Spotify…) e tarefas em texto, na ordem que quiser.
-- A família vê no App a apostila das turmas em que o aluno está matriculado.
--   • Quem edita: direção, coordenação e o professor da turma (ou quem recebeu acesso "editar").
--   • Quem vê no ICM: direção, coordenação, secretaria e os professores com acesso à turma.
--   • No App: só a família do aluno matriculado (matrícula + código), e só os itens publicados.
--   • Arquivos no bucket "materiais" (público para leitura, com nome aleatório no endereço;
--     só quem edita a turma envia ou apaga). Limite de 30 MB por arquivo.
-- =====================================================================

create table if not exists public.apostilas (
  turma_id text primary key,
  itens jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid
);
alter table public.apostilas enable row level security;   -- sem políticas: só pelas funções abaixo

create or replace function public.pode_editar_apostila(p_turma text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(meu_papel() in ('admin', 'coordenacao'), false) or p_turma in (select turmas_editaveis())
$$;

-- ICM: ler a apostila de uma turma
create or replace function public.apostila_turma(p_turma text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if meu_papel() is null then raise exception 'Acesso restrito.'; end if;
  if meu_papel() not in ('admin', 'coordenacao', 'secretaria') and p_turma not in (select minhas_turmas()) then raise exception 'Esta turma não é sua.'; end if;
  return coalesce((select jsonb_build_object('itens', itens, 'atualizado_em', atualizado_em) from apostilas where turma_id = p_turma),
                  jsonb_build_object('itens', '[]'::jsonb));
end $$;

-- ICM: gravar a apostila inteira (ordem, itens novos, itens retirados)
create or replace function public.salvar_apostila(p_turma text, p_itens jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not pode_editar_apostila(p_turma) then raise exception 'Só o professor da turma ou a coordenação editam a apostila.'; end if;
  if jsonb_typeof(p_itens) <> 'array' then raise exception 'Formato inválido.'; end if;
  if jsonb_array_length(p_itens) > 300 then raise exception 'Limite de 300 itens por apostila.'; end if;
  if not exists (select 1 from registros where colecao = 'turmas' and id = p_turma) then raise exception 'Turma não encontrada.'; end if;
  insert into apostilas (turma_id, itens, atualizado_em, atualizado_por) values (p_turma, p_itens, now(), auth.uid())
    on conflict (turma_id) do update set itens = excluded.itens, atualizado_em = now(), atualizado_por = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- App: apostilas das turmas em que o aluno está matriculado (só itens publicados)
create or replace function public.app_apostilas(p_matricula text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := app_conferir_familia(p_matricula, p_codigo); r jsonb;
begin
  if v_id = 'bloqueado' then return jsonb_build_object('erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  if v_id = 'negado' then return jsonb_build_object('erro', 'Matrícula ou código inválidos.'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('turma_id', t.id, 'turma', t.dados->>'nome', 'modalidade', t.dados->>'modalidade',
           'itens', coalesce((select jsonb_agg(i order by o) from jsonb_array_elements(a.itens) with ordinality as x(i, o)
                              where coalesce(i->>'publicado', 'true') <> 'false'), '[]'::jsonb))
         order by t.dados->>'nome'), '[]'::jsonb) into r
    from registros t
    join apostilas a on a.turma_id = t.id
    where t.colecao = 'turmas' and coalesce(t.dados->>'status', 'ativa') <> 'encerrada'
      and exists (select 1 from registros m where m.colecao = 'matriculas' and m.dados->>'turma_id' = t.id
                  and m.dados->>'aluno_id' = v_id and coalesce(m.dados->>'status', 'ativo') = 'ativo' and coalesce(m.dados->>'saida', '') = '');
  return jsonb_build_object('turmas', r);
end $$;

revoke all on function public.pode_editar_apostila(text), public.apostila_turma(text), public.salvar_apostila(text, jsonb) from public, anon;
grant execute on function public.pode_editar_apostila(text), public.apostila_turma(text), public.salvar_apostila(text, jsonb) to authenticated;
grant execute on function public.app_apostilas(text, text) to anon, authenticated;

-- Arquivos da apostila: materiais/<turma_id>/<nome aleatório>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materiais', 'materiais', true, 31457280,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp',
        'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists materiais_enviar on storage.objects;
create policy materiais_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'materiais' and public.pode_editar_apostila((storage.foldername(name))[1]));
drop policy if exists materiais_apagar on storage.objects;
create policy materiais_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'materiais' and public.pode_editar_apostila((storage.foldername(name))[1]));

notify pgrst, 'reload schema';
