-- ICM SISTEMA — Atualização 19: contas fixas no financeiro (água, luz, internet, aluguel…)
-- Cada conta fixa gera, por mês, uma despesa prevista em Lançamentos. Mesmo acesso das demais contas do financeiro:
-- direção e coordenação leem e gravam. Rode este arquivo uma vez no SQL Editor do Supabase.

insert into public.acesso (colecao, ler, escrever) values
  ('fin_contas_fixas', '{admin,coordenacao}', '{admin,coordenacao}')
on conflict (colecao) do update set ler = excluded.ler, escrever = excluded.escrever;
