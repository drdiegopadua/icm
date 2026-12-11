-- ICM SISTEMA — Atualização 22: sem código do autenticador para entrar
-- Ninguém precisa mais do código do Google/Microsoft Authenticator para entrar no sistema.
-- Rode este arquivo uma vez no SQL Editor do Supabase (depois das atualizações anteriores).

-- Desliga a exigência para todos (perfis e convites pendentes)
update public.perfis set exige_2fa = false where exige_2fa;
update public.convites set exige_2fa = false where exige_2fa;

-- O papel da pessoa passa a valer só com a senha (sem exigir sessão aal2)
create or replace function public.meu_papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;

notify pgrst, 'reload schema';
