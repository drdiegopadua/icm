-- ICM SISTEMA — Atualização 23: quem tem acesso ao Sistema ICM também entra no App do Instituto
-- Antes, só administração, coordenação e quem opera a van entravam no app.
-- Agora, qualquer usuário ativo do sistema entra. O app recebe o "papel" da pessoa:
--   coordenacao → administração e coordenação (painel da van e acesso completo do app)
--   transporte  → quem opera a van
--   equipe      → demais perfis (professores, secretaria etc.): entram e veem a tela inicial
-- Rode este arquivo uma vez no SQL Editor do Supabase.

create or replace function public.app_papel_equipe() returns text
language sql stable security definer set search_path = public as $$
  select case
           when p.papel in ('admin', 'coordenacao') then 'coordenacao'
           when p.opera_van then 'transporte'
           else 'equipe'
         end
  from perfis p
  where p.id = auth.uid() and p.ativo
$$;

grant execute on function public.app_papel_equipe() to authenticated;

notify pgrst, 'reload schema';
