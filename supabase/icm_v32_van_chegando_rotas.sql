-- ICM SISTEMA — Atualização 32: aviso "a van está chegando" nas duas rotas
-- O que muda em relação à v27:
--  - paradas das DUAS rotas (ida Grama → Sede e volta Sede → Grama), com as posições do mapa do app;
--  - só avisa paradas que a van ainda vai passar (não avisa quem ficou para trás no raio de 800 m);
--  - o texto diz quanto falta, mais ou menos, em minutos;
--  - liga o agendamento (a cada minuto chama a função push-van, que já está publicada).
-- Rode este arquivo uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).
-- Precisa das extensões pg_cron e pg_net (já ativas: são usadas pelo lembrete de aula).

create extension if not exists pg_cron;
create extension if not exists pg_net;

delete from public.rota_paradas where rota_id in ('grama-sede', 'sede-grama');
insert into public.rota_paradas (rota_id, ordem, nome, lat, lng) values
('grama-sede', 1, 'Pracinha da Grama', -20.06425, -41.11505),
('grama-sede', 2, 'Escola Idolino (Grama)', -20.06717, -41.11612),
('grama-sede', 3, 'INSS', -20.0698, -41.11981),
('grama-sede', 4, 'Rodoviária de Afonso Cláudio', -20.07287, -41.12464),
('grama-sede', 5, 'Comercial Humberto (antiga banca de revistas)', -20.07538, -41.12558),
('grama-sede', 6, 'Banco do Brasil', -20.07785, -41.12424),
('grama-sede', 7, 'Igreja Maranata', -20.07323, -41.12496),
('grama-sede', 8, 'Pousada Pingos (São Vicente)', -20.07993, -41.12293),
('grama-sede', 9, 'Praça do São Vicente', -20.08053, -41.12439),
('grama-sede', 10, 'Igreja Católica (São Vicente)', -20.08217, -41.12578),
('grama-sede', 11, 'Comercial Delpupo', -20.08285, -41.122),
('grama-sede', 12, 'Rotatória do Campo 20 (Mercearia Ideal)', -20.0861, -41.12031),
('grama-sede', 13, 'Bar Castanheira', -20.08802, -41.11947),
('grama-sede', 14, 'Bar do Ademir', -20.09219, -41.11977),
('grama-sede', 15, 'Instituto Cultural das Montanhas', -20.09255, -41.12027),
('sede-grama', 1, 'Instituto Cultural das Montanhas', -20.09311, -41.12004),
('sede-grama', 2, 'Bar do Ademir', -20.09219, -41.11977),
('sede-grama', 3, 'Bar Castanheira', -20.08802, -41.11947),
('sede-grama', 4, 'Rotatória do Campo 20 (Mercearia Ideal)', -20.08607, -41.12018),
('sede-grama', 5, 'Pousada Pingos (São Vicente)', -20.08144, -41.12182),
('sede-grama', 6, 'Comercial Delpupo', -20.08285, -41.122),
('sede-grama', 7, 'Igreja Católica (São Vicente)', -20.08258, -41.1258),
('sede-grama', 8, 'Praça do São Vicente', -20.08065, -41.12431),
('sede-grama', 9, 'Banco do Brasil', -20.07785, -41.12424),
('sede-grama', 10, 'Supermercado Schwambach', -20.07681, -41.12527),
('sede-grama', 11, 'Igreja Católica Matriz (Afonso Cláudio)', -20.07447, -41.12491),
('sede-grama', 12, 'Igreja Maranata', -20.07359, -41.12467),
('sede-grama', 13, 'INSS', -20.0698, -41.11981),
('sede-grama', 14, 'Escola Idolino (Grama)', -20.06717, -41.11612),
('sede-grama', 15, 'Pracinha da Grama', -20.06425, -41.11505);

create or replace function public.van_chegando_pendentes()
returns table(endpoint text, p256dh text, auth text, titulo text, texto text, url text)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with ativos as (
    select v.rota_id, v.lat, v.lng from van_posicao_atual v join rotas o on o.id = v.rota_id
    where v.em_rota and o.em_andamento and v.atualizado_em > now() - interval '3 minutes'
  ),
  dist as (
    select a.rota_id, p.nome as parada, p.ordem,
           sqrt(power((a.lat - p.lat) * 111000, 2) + power((a.lng - p.lng) * 111000 * cos(radians(a.lat)), 2)) as m
    from ativos a join rota_paradas p on p.rota_id = a.rota_id
  ),
  -- parada mais perto da van agora = onde ela está na rota
  atual as (
    select distinct on (rota_id) rota_id, ordem from dist order by rota_id, m
  ),
  proximas as (
    select d.rota_id, d.parada, d.m from dist d join atual t on t.rota_id = d.rota_id
    where d.m <= 800 and d.ordem >= t.ordem
  ),
  na_parada as (
    select pr.rota_id, pr.parada, pr.m, r.id as aluno
    from proximas pr join registros r on r.colecao = 'alunos'
    where coalesce((r.dados->'van'->>'usa')::boolean, false)
      and r.dados->>'status' = 'ativo'
      and r.dados->'van'->>'ponto' = pr.parada
  ),
  novos as (
    insert into van_avisos (rota_id, aluno_id, parada)
    select rota_id, aluno, parada from na_parada
    on conflict do nothing
    returning rota_id, aluno_id, parada
  )
  select i.endpoint, i.p256dh, i.auth, 'A van está chegando'::text,
         ('A van chega ao ponto ' || n.parada ||
          case when np.m < 250 then ' em instantes.'
               else ' em cerca de ' || greatest(1, round(np.m / 300))::int || ' min.' end)::text,
         '#/van'::text
  from novos n
  join na_parada np on np.rota_id = n.rota_id and np.aluno = n.aluno_id and np.parada = n.parada
  join push_inscricoes i on i.aluno_id = n.aluno_id;
end $$;

revoke all on function public.van_chegando_pendentes() from public, anon, authenticated;
grant execute on function public.van_chegando_pendentes() to service_role;

-- Agendamento: a cada minuto. Não tem senha: a função só envia o que o banco já decidiu.
select cron.unschedule('van-chegando') where exists (select 1 from cron.job where jobname = 'van-chegando');
select cron.schedule('van-chegando', '* * * * *', $cron$
  select net.http_post(
    url := 'https://syzqaxqwzgcjompqlhjg.supabase.co/functions/v1/push-van',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer sb_publishable_csL0JsrIatdgCivnI6L58A_T9jFbGQS"}'::jsonb,
    body := '{}'::jsonb);
$cron$);

notify pgrst, 'reload schema';
