-- ICM SISTEMA — Atualização 27: aviso "a van está chegando" no celular da família
-- Quando a van entra no raio de 800 m do ponto de um aluno, a família recebe um push (uma vez por dia e por parada).
-- Rode este arquivo uma vez no SQL Editor do Supabase. Depois, rode também o agendamento no fim (comentado).

-- Paradas da rota (coordenadas) para o banco calcular a distância da van
create table if not exists public.rota_paradas (
  rota_id text not null, ordem int not null, nome text not null, lat double precision not null, lng double precision not null,
  primary key (rota_id, nome)
);
alter table public.rota_paradas enable row level security;   -- sem política: só as funções leem
insert into public.rota_paradas (rota_id, ordem, nome, lat, lng) values
('grama-sede', 1, 'Pracinha da Grama', -20.06421, -41.11503),
('grama-sede', 2, 'Escola Idolino (Grama)', -20.06724, -41.11618),
('grama-sede', 3, 'INSS', -20.0699, -41.11978),
('grama-sede', 4, 'Rodoviária de Afonso Cláudio', -20.073, -41.12455),
('grama-sede', 5, 'Comercial Humberto (antiga banca de revistas)', -20.07538, -41.12566),
('grama-sede', 6, 'Banco do Brasil', -20.07785, -41.12424),
('grama-sede', 7, 'Igreja Maranata', -20.07375, -41.12401),
('grama-sede', 8, 'Pousada Pingos (São Vicente)', -20.07984, -41.12284),
('grama-sede', 9, 'Praça do São Vicente', -20.08057, -41.12446),
('grama-sede', 10, 'Igreja Católica (São Vicente)', -20.08225, -41.12578),
('grama-sede', 11, 'Comercial Delpupo', -20.08286, -41.12201),
('grama-sede', 12, 'Rotatória do Campo 20 (Mercearia Ideal)', -20.08611, -41.1203),
('grama-sede', 13, 'Bar Castanheira', -20.08793, -41.11956),
('grama-sede', 14, 'Bar do Ademir', -20.09225, -41.11975),
('grama-sede', 15, 'Instituto Cultural das Montanhas', -20.09311, -41.12004)

on conflict (rota_id, nome) do update set ordem = excluded.ordem, lat = excluded.lat, lng = excluded.lng;

-- Avisos já enviados (um por aluno, por parada, por dia)
create table if not exists public.van_avisos (
  rota_id text not null, aluno_id text not null, parada text not null, dia date not null default current_date,
  primary key (rota_id, aluno_id, parada, dia)
);
alter table public.van_avisos enable row level security;

-- Devolve as famílias que devem receber o aviso agora (chamada pela Edge Function push-van)
create or replace function public.van_chegando_pendentes()
returns table(endpoint text, p256dh text, auth text, titulo text, texto text, url text)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with ativos as (
    select v.rota_id, v.lat, v.lng from van_posicao_atual v join rotas o on o.id = v.rota_id
    where v.em_rota and o.em_andamento and v.atualizado_em > now() - interval '3 minutes'
  ),
  proximas as (
    select a.rota_id, p.nome as parada
    from ativos a join rota_paradas p on p.rota_id = a.rota_id
    where sqrt(power((a.lat - p.lat) * 111000, 2) + power((a.lng - p.lng) * 111000 * cos(radians(a.lat)), 2)) <= 800
  ),
  na_parada as (
    select pr.rota_id, pr.parada, r.id as aluno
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
         ('A van chega em instantes ao ponto ' || n.parada || '.')::text, '#/van'::text
  from novos n join push_inscricoes i on i.aluno_id = n.aluno_id;
end $$;

revoke all on function public.van_chegando_pendentes() from public, anon, authenticated;
grant execute on function public.van_chegando_pendentes() to service_role;
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Agendamento (rode depois de publicar a função push-van e de ativar as extensões pg_cron e pg_net
-- em Database > Extensions). Roda a cada minuto. Não tem senha: a função só envia o que o banco já decidiu.
-- select cron.schedule('van-chegando', '* * * * *', $$
--   select net.http_post(
--     url := 'https://syzqaxqwzgcjompqlhjg.supabase.co/functions/v1/push-van',
--     headers := '{"Content-Type":"application/json","Authorization":"Bearer sb_publishable_csL0JsrIatdgCivnI6L58A_T9jFbGQS"}'::jsonb,
--     body := '{}'::jsonb);
-- $$);
