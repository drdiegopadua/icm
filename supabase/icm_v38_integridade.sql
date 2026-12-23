-- =====================================================================
-- ICM v38 — Integridade dos dados no próprio banco
-- 1) Todo registro precisa ter conteúdo em formato de objeto e um id preenchido.
-- 2) O banco não deixa apagar algo que ainda está em uso:
--    - aluno com matrícula em turma ou empréstimo de patrimônio em aberto;
--    - turma com aulas realizadas ou matrículas;
--    - bem do patrimônio que já teve empréstimo (o histórico precisa dele);
--    - projeto com turmas.
--    A tela já fazia essas conferências; agora elas valem também no banco.
-- Pode rodar mais de uma vez.
-- =====================================================================

-- 1) Formato mínimo de cada registro
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'registros_dados_objeto') then
    alter table public.registros add constraint registros_dados_objeto check (jsonb_typeof(dados) = 'object') not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'registros_id_preenchido') then
    alter table public.registros add constraint registros_id_preenchido check (length(trim(id)) > 0 and length(trim(colecao)) > 0) not valid;
  end if;
end $$;
-- Confere também os registros antigos (se algum estiver fora do formato, o aviso aparece aqui e nada é alterado)
do $$
begin
  begin alter table public.registros validate constraint registros_dados_objeto;
  exception when check_violation then raise notice 'Há registros antigos com conteúdo fora do formato; os novos já são conferidos.'; end;
  begin alter table public.registros validate constraint registros_id_preenchido;
  exception when check_violation then raise notice 'Há registros antigos sem id; os novos já são conferidos.'; end;
end $$;

-- 2) Não apagar o que ainda está em uso
create or replace function public.impedir_exclusao_em_uso() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if old.colecao = 'alunos' then
    select count(*) into n from registros where colecao = 'matriculas' and dados->>'aluno_id' = old.id;
    if n > 0 then raise exception 'Este aluno ainda tem % matrícula(s) em turma. Tire das turmas antes de excluir.', n; end if;
    select count(*) into n from registros where colecao = 'emprestimos' and dados->>'aluno_id' = old.id and dados->>'status' = 'ativo';
    if n > 0 then raise exception 'Este aluno está com % empréstimo(s) de patrimônio em aberto. Registre a devolução antes de excluir.', n; end if;
  elsif old.colecao = 'turmas' then
    select count(*) into n from registros where colecao = 'aulas' and dados->>'turma_id' = old.id and dados->>'status' = 'realizada';
    if n > 0 then raise exception 'Turma com aulas realizadas não pode ser excluída (histórico para prestação de contas). Encerre a turma.'; end if;
    select count(*) into n from registros where colecao = 'matriculas' and dados->>'turma_id' = old.id;
    if n > 0 then raise exception 'Esta turma ainda tem % matrícula(s). Tire os alunos antes de excluir.', n; end if;
  elsif old.colecao = 'patrimonio' then
    select count(*) into n from registros where colecao = 'emprestimos' and dados->>'item_id' = old.id;
    if n > 0 then raise exception 'Este bem tem % empréstimo(s) no histórico e não pode ser apagado. Use "Baixa patrimonial".', n; end if;
  elsif old.colecao = 'projetos' then
    select count(*) into n from registros where colecao = 'turmas' and dados->>'projeto_id' = old.id;
    if n > 0 then raise exception 'Este projeto tem % turma(s). Remova ou transfira as turmas antes de excluir.', n; end if;
  end if;
  return old;
end $$;

drop trigger if exists registros_exclusao_em_uso on public.registros;
create trigger registros_exclusao_em_uso before delete on public.registros
  for each row when (old.colecao in ('alunos', 'turmas', 'patrimonio', 'projetos'))
  execute function public.impedir_exclusao_em_uso();

-- Índices para as buscas que o banco faz nessas conferências
create index if not exists registros_turma_todas on public.registros ((dados->>'turma_id')) where colecao in ('aulas', 'matriculas');
create index if not exists registros_item on public.registros ((dados->>'item_id')) where colecao = 'emprestimos';
create index if not exists registros_projeto on public.registros ((dados->>'projeto_id')) where colecao = 'turmas';

notify pgrst, 'reload schema';
