# Como o ICM Sistema funciona por dentro

Guia para quem vai dar manutenção (programador novo, suporte ou outra IA). Leia antes de mexer.
Esta pasta `docs/` **não** vai para o site público (ver `.vercelignore`).

## 1. Visão geral

| Peça | Onde | O que é |
|---|---|---|
| **Sistema de gestão** (secretaria, coordenação, professores) | `index.html` + `js/` + `css/` | Site de uma página só, em JavaScript puro (sem framework e sem etapa de build). Publicado em `institutodasmontanhas.vercel.app`. |
| **App das famílias e da equipe** | `app/` | Outro site de uma página, publicado em `/app/`. Telas por `#/rota`. Fala com o banco **só por funções RPC** com matrícula + código da família. |
| **Banco de dados** | Supabase (Postgres + Auth + Storage) | Projeto `syzqaxqwzgcjompqlhjg`. As regras de acesso valem **no banco** (RLS), não só na tela. |
| **Funções no servidor** | `supabase/functions/` | Envio de notificações (push), lembretes de aula, posição da van. |
| **Automações** | `automacoes/ICM-Automacoes.gs` | Google Apps Script: backup diário às 2h no Google Drive e avisos às 7h. |

Publicação: todo `git push` na branch `main` publica o site automaticamente na Vercel. **Tudo que vai para o git fica público**, exceto o que está em `.vercelignore`.

## 2. Organização do código (sistema de gestão)

```
js/
  core/      utilitários e interface: ui.js (modal, toast, campos, menu ⋯), util.js, auth*.js, listas.js (listas editáveis com "+"), extras.js (busca Ctrl K)
  data/      regras de negócio e acesso aos dados
    store.js            armazenamento do MODO DEMONSTRAÇÃO (localStorage, dados fictícios do seed*.js)
    store-supabase.js   armazenamento REAL (Supabase) — mesma interface do store.js
    api.js              regras centrais: alunos, turmas, aulas, projetos, eventos, usuários
    api-patrimonio.js   patrimônio, empréstimos e histórico do bem
    api-*.js            demais módulos (gestão, comunidade, financeiro, rotina/backup, integridade…)
    constants.js        listas fixas e a tabela de PERMISSÕES por cargo
  pages/     uma tela por arquivo (ICM.pages.nome = async function (el, params, query))
  reports/   relatórios imprimíveis (ICM.reports.generate('tipo', parâmetros))
  app.js     menu, rotas (#/...) e alertas do topo
```

Regra de ouro: **as telas só falam com `ICM.api`**; nunca direto com o banco. Cada função da api confere a permissão (`need('perm')`) antes de agir.

### Modo demonstração x banco real
- `?demo` no endereço (ou sem configuração do Supabase) usa `store.js`: dados fictícios no navegador, senha `icm@2026`. Nada vai para o banco.
- Com Supabase configurado, `store-supabase.js` assume. As telas não mudam.

## 3. Banco de dados

### A "tabela genérica" `registros`
A maior parte dos dados fica em **uma tabela**: `registros(colecao, id, dados jsonb)`. Cada "coleção" (alunos, turmas, aulas, emprestimos…) é um conjunto de linhas com o mesmo `colecao`.
- Vantagem: criar um módulo novo não exige mudar o banco.
- Cuidado: o banco não sabe que `matriculas.aluno_id` aponta para um aluno. Por isso existem:
  - a trava **`impedir_exclusao_em_uso`** (SQL v38): não deixa apagar aluno, turma, bem ou projeto que ainda está em uso;
  - a **Conferência de integridade** (Gestão → Backup e privacidade), que procura ligações quebradas e números repetidos.
- Dados sensíveis do aluno (saúde, documentos, renda) ficam na coleção `alunos_privado`, com acesso mais restrito.

### Tabelas próprias
`perfis` (cargo de cada usuário), `convites`, `config`, `auditoria`, `acesso` (quem lê/grava cada coleção), `portal_tentativas` (limite de tentativas das famílias), `apostilas`, push, van (`rotas`, `rota_paradas`, `van_*`).

### Quem pode o quê
- Tabela `acesso(colecao, ler[], escrever[])` + funções `pode_ler` / `pode_gravar` + `meu_papel()`.
- Professor: só as turmas dele (`minhas_turmas()`, `turmas_editaveis()`).
- Na tela, as mesmas regras estão em `ICM.C.PERMISSOES` (`constants.js`) e `ICM.auth.can('perm')`. **A tela esconde; o banco garante.**

### Mudanças no banco
- Cada mudança é um arquivo `supabase/icm_vNN_assunto.sql`, rodado à mão no SQL Editor do Supabase, em ordem. Todos podem rodar mais de uma vez.
- Funções usam `security definer set search_path = public` e terminam com `notify pgrst, 'reload schema'`.
- Funções do App das famílias recebem `p_matricula` + `p_codigo`, conferem com `app_conferir_familia` e devolvem `{erro}` em vez de erro grave (para o limite de tentativas funcionar).
- Tudo que a família pede para mudar (ponto da van, cadastro, justificativa de falta) vira **pedido** e só vale depois do aceite da secretaria (SQL v37, tela Alunos → Pedidos das famílias).

## 4. Testes automáticos

```
node tests/rodar.mjs              # todos (≈2 min)
node tests/rodar.mjs patrimônio   # só os que têm a palavra no nome
```
- Abrem o sistema em **modo demonstração** num Chrome sem janela e com perfil temporário: **não tocam o banco real**.
- Os casos ficam em `tests/casos.js`. Há um teste que abre **todas as telas do menu** como admin, secretaria e professor e falha se alguma der erro.
- **Rode antes de publicar qualquer mudança.** Ao corrigir um erro, acrescente um caso que o pegaria.

## 5. Backup e recuperação
1. **Automático:** todo dia às 2h, `ICM-Automacoes.gs` salva o banco inteiro em `.json.gz` na pasta BACKUP ICM do Drive (guarda 30 dias).
2. **Manual:** Gestão → Backup e privacidade → "Baixar backup completo" (todas as coleções).
3. **Teste mensal:** na mesma tela, "Testar um backup (sem restaurar)": abre o arquivo, conta tudo e compara com o sistema. Não altera nada.
4. Restaurar substitui dados: só com a direção, e depois de baixar um backup do estado atual.
- Fotos e anexos ficam no Storage do Supabase (bucket `arquivos`), não dentro do backup.

## 6. Segredos — nunca no código, no git ou em conversa
- Chave `service_role` do Supabase e chave privada VAPID (push). A privada fica em `supabase/push/.vapid-privada.txt`, fora do git.
- Códigos de acesso das famílias e dos aparelhos da van (`criar_dispositivo_van`): mostrados uma vez só.
- A chave `sb_publishable_...` que aparece no código é **pública de propósito**; a proteção é o RLS.

## 7. Roteiro para uma mudança segura
1. Rodar `node tests/rodar.mjs` e ver tudo verde antes de começar.
2. Mudar o código. Se mexer no banco, criar `supabase/icm_vNN_*.sql` e testar num Postgres local antes.
3. Se mudou arquivos que o navegador guarda, aumentar a versão do cache em `sw.js` (`icm-app-vNN`) ou `app/sw.js`.
4. Rodar os testes de novo e conferir a tela no modo demonstração (`?demo`).
5. Commit e push na `main` (publica sozinho). SQL novo: avisar quem roda no Supabase.
