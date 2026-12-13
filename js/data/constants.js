/* Domínios fixos do sistema */
(function () {
  window.ICM = window.ICM || {};

  ICM.C = {
    ORG: {
      nome: 'Instituto Cultural das Montanhas',
      razao: 'Instituto Três Pontões de Ação Social e Cultural — Instituto Cultural das Montanhas',
      cnpj: '51.892.817/0001-52',
      cidade: 'Afonso Cláudio — ES',
      endereco: 'Rua Alcino Martins de Souza, nº 110, João Valim, Afonso Cláudio — ES, CEP 29600-000',
      email: 'institutoculturaldasmontanhas@gmail.com',
      site: 'institutoculturaldasmontanhas.org',
      instagram: '@institutodasmontanhas'
    },

    AREAS: {
      cultura: { nome: 'Cultura', cor: '#8b5cf6', icon: 'music' },
      musica: { nome: 'Música', cor: '#d946ef', icon: 'music' },
      artes: { nome: 'Artes', cor: '#e11d48', icon: 'sparkles' },
      esporte: { nome: 'Esporte', cor: '#f97316', icon: 'ball' },
      meio_ambiente: { nome: 'Meio Ambiente', cor: '#10b981', icon: 'leaf' },
      educacao: { nome: 'Educação', cor: '#3b82f6', icon: 'school' },
      saude: { nome: 'Saúde', cor: '#ec4899', icon: 'heartPulse' }
    },

    PAPEIS: {
      admin: { nome: 'Administrador', desc: 'Acesso total, inclusive usuários e auditoria' },
      coordenacao: { nome: 'Coordenação', desc: 'Projetos, turmas, alunos, eventos e relatórios' },
      secretaria: { nome: 'Secretaria / Social', desc: 'Matrículas e cadastro completo dos alunos' },
      professor: { nome: 'Professor(a)', desc: 'Somente as próprias turmas e seus alunos' }
    },

    // Matriz de permissões (espelhada nas políticas RLS do Supabase — ver supabase/schema.sql)
    PERMISSOES: {
      'calendario.editar': ['admin', 'coordenacao', 'secretaria'],
      'chat.grupos': ['admin', 'coordenacao'],
      'alunos.ver_todos': ['admin', 'coordenacao', 'secretaria'],
      'alunos.editar': ['admin', 'coordenacao', 'secretaria'],
      'alunos.sensivel': ['admin', 'coordenacao', 'secretaria'],
      'alunos.excluir': ['admin', 'coordenacao'],
      'projetos.editar': ['admin', 'coordenacao'],
      'turmas.editar': ['admin', 'coordenacao'],
      'turmas.alunos': ['admin', 'coordenacao', 'secretaria'],
      'aulas.registrar': ['admin', 'coordenacao', 'professor'],
      'ocorrencias.registrar': ['admin', 'coordenacao', 'secretaria', 'professor'],
      'eventos.editar': ['admin', 'coordenacao'],
      'relatorios.gerais': ['admin', 'coordenacao'],
      'usuarios.gerenciar': ['admin'],
      'auditoria.ver': ['admin'],
      'patrimonio.editar': ['admin', 'coordenacao'],
      'patrimonio.emprestar': ['admin', 'coordenacao', 'secretaria'],
      'patrimonio.valores': ['admin', 'coordenacao', 'secretaria'],
      'espera.gerir': ['admin', 'coordenacao', 'secretaria'],
      'reunioes.gerir': ['admin', 'coordenacao', 'secretaria'],
      'voluntarios.gerir': ['admin', 'coordenacao'],
      'certificados.emitir': ['admin', 'coordenacao', 'secretaria'],
      'doadores.gerir': ['admin', 'coordenacao'],
      'associados.gerir': ['admin', 'coordenacao', 'secretaria'],
      'pesquisas.gerir': ['admin', 'coordenacao'],
      'agenda.reservar': ['admin', 'coordenacao', 'secretaria'],
      'agenda.gerir': ['admin', 'coordenacao'],
      'estoque.ver': ['admin', 'coordenacao', 'secretaria'],
      'estoque.movimentar': ['admin', 'coordenacao', 'secretaria'],
      'estoque.editar': ['admin', 'coordenacao'],
      'equipe.gerir': ['admin', 'coordenacao'],
      'equipe.assinaturas': ['admin', 'coordenacao'],
      'pedagogico.gestao': ['admin', 'coordenacao'],
      'listas.editar': ['admin', 'coordenacao'],
      'equipe.salarios': ['admin'],
      'avisos.enviar': ['admin', 'coordenacao', 'secretaria', 'professor'],
      'avisos.modelos': ['admin', 'coordenacao'],
      'assinaturas.solicitar': ['admin', 'coordenacao', 'secretaria'],
      'governanca.gerir': ['admin'],
      'governanca.ver': ['admin', 'coordenacao'],
      'importar.dados': ['admin', 'coordenacao'],
      'docinst.ver': ['admin', 'coordenacao', 'secretaria'],
      'docinst.gerir': ['admin', 'coordenacao'],
      'financeiro.ver': ['admin', 'coordenacao'],
      'financeiro.lancar': ['admin', 'coordenacao'],
      'financeiro.aprovar': ['admin'],
      'bolsas.gerir': ['admin', 'coordenacao'],
      'bolsas.aprovar': ['admin'],
      'compras.solicitar': ['admin', 'coordenacao', 'secretaria', 'professor'],
      'compras.cotar': ['admin', 'coordenacao', 'secretaria'],
      'compras.aprovar': ['admin'],
      'campanhas.gerir': ['admin', 'coordenacao'],
      'social.gerir': ['admin', 'coordenacao', 'secretaria'],
      'avaliacoes.registrar': ['admin', 'coordenacao', 'professor'],
      'backup.exportar': ['admin'],
      'privacidade.gerir': ['admin']
    },

    // Documentos da instituição — validade padrão (dias) e onde emitir
    DOCS_INST: {
      cnd_federal: { nome: 'CND Federal (Receita/PGFN)', dias: 180, repasse: true, link: 'https://solucoes.receita.fazenda.gov.br/Servicos/certidaointernet/PJ/Emitir' },
      crf_fgts: { nome: 'CRF — Regularidade do FGTS', dias: 30, repasse: true, link: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf' },
      cndt: { nome: 'CNDT — Débitos Trabalhistas', dias: 180, repasse: true, link: 'https://cndt-certidao.tst.jus.br/inicio.faces' },
      cnd_estadual: { nome: 'CND Estadual', dias: 90, repasse: true, link: '' },
      cnd_municipal: { nome: 'CND Municipal', dias: 90, repasse: true, link: '' },
      cepim: { nome: 'Consulta CEPIM (entidades impedidas)', dias: 30, repasse: true, link: 'https://portaldatransparencia.gov.br/sancoes/cepim' },
      cnpj: { nome: 'Cartão CNPJ', dias: 0, repasse: false, link: 'https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp' },
      alvara: { nome: 'Alvará de funcionamento', dias: 365, repasse: false, link: '' },
      avcb: { nome: 'AVCB — Corpo de Bombeiros', dias: 1095, repasse: false, link: '' },
      sanitaria: { nome: 'Licença sanitária', dias: 365, repasse: false, link: '' },
      cmdca: { nome: 'Registro no CMDCA', dias: 1460, repasse: true, link: '' },
      cmas: { nome: 'Inscrição no CMAS', dias: 0, repasse: false, link: '' },
      cebas: { nome: 'CEBAS', dias: 1095, repasse: false, link: '' },
      utilidade: { nome: 'Título de Utilidade Pública', dias: 0, repasse: false, link: '' },
      estatuto: { nome: 'Estatuto registrado em cartório', dias: 0, repasse: true, link: '' },
      ata_eleicao: { nome: 'Ata de eleição da diretoria atual', dias: 0, repasse: true, link: '' },
      outro: { nome: 'Outro documento', dias: 0, repasse: false, link: '' }
    },

    CATEGORIAS_ESTOQUE: {
      uniforme: { nome: 'Uniformes', cor: '#2563eb', icon: 'user' },
      didatico: { nome: 'Material didático', cor: '#8b5cf6', icon: 'book' },
      esportivo: { nome: 'Material esportivo', cor: '#f97316', icon: 'ball' },
      limpeza: { nome: 'Limpeza e higiene', cor: '#0891b2', icon: 'sparkles' },
      alimentacao: { nome: 'Alimentação / lanche', cor: '#10b981', icon: 'heart' },
      escritorio: { nome: 'Escritório', cor: '#64748b', icon: 'clipboard' },
      outro: { nome: 'Outros', cor: '#475569', icon: 'more' }
    },
    UNIDADES: ['un', 'par', 'pct', 'cx', 'resma', 'kg', 'L', 'rolo', 'kit'],

    VINCULOS: { clt: 'CLT', pj: 'PJ / MEI', rpa: 'Autônomo (RPA)', estagio: 'Estágio', bolsista: 'Bolsista', cedido: 'Cedido (parceiro/prefeitura)' },
    DOCS_EQUIPE: {
      rg: { nome: 'RG', validade: false }, cpf: { nome: 'CPF', validade: false }, ctps: { nome: 'Carteira de trabalho', validade: false },
      residencia: { nome: 'Comprovante de residência', validade: true },
      antecedentes: { nome: 'Certidão de antecedentes criminais', validade: true, obrig: true },
      aso: { nome: 'ASO — atestado de saúde ocupacional', validade: true },
      registro: { nome: 'Registro profissional (CREF, CRP…)', validade: true },
      diploma: { nome: 'Diploma / certificado de formação', validade: false },
      contrato: { nome: 'Contrato assinado', validade: false },
      pis: { nome: 'PIS / NIS', validade: false },
      titulo: { nome: 'Título de eleitor', validade: false },
      reservista: { nome: 'Certificado de reservista', validade: false },
      bancario: { nome: 'Comprovante da conta bancária', validade: false },
      outro: { nome: 'Outro documento', validade: true }
    },
    // ---------- Financeiro ----------
    RUBRICAS: {
      pessoal: 'Pessoal e encargos', servicos_pf: 'Serviços de terceiros — PF', servicos_pj: 'Serviços de terceiros — PJ',
      material_consumo: 'Material de consumo', material_permanente: 'Equipamentos e material permanente', alimentacao: 'Alimentação',
      transporte: 'Transporte e deslocamento', comunicacao: 'Comunicação e divulgação', administrativas: 'Despesas administrativas (água, luz, internet, aluguel)',
      tarifas: 'Tarifas bancárias', impostos: 'Impostos e taxas', outras: 'Outras despesas'
    },
    CATEGORIAS_RECEITA: {
      repasse: 'Repasse de parceria / convênio', incentivo: 'Captação via lei de incentivo', doacao_pf: 'Doação — pessoa física', doacao_pj: 'Doação — empresa / fundação',
      mensalidade: 'Contribuição de associados', evento: 'Eventos e bazar', rendimento: 'Rendimento de aplicação', outra: 'Outras receitas'
    },
    TIPOS_CONTA_FIN: { corrente: 'Conta corrente', especifica: 'Conta específica de parceria', aplicacao: 'Aplicação', caixa: 'Caixa (dinheiro)' },
    // Vida útil para depreciação linear (anos) — referência: tabela da Receita Federal (IN RFB 1.700/2017)
    VIDA_UTIL: { informatica: 5, climatizacao: 10, eletrodomestico: 10, audio_video: 5, instrumento: 10, esportivo: 5, jardinagem: 5, mobiliario: 10, outro: 10 },

    // ---------- Acompanhamento social e evolução ----------
    ORGAOS_REDE: ['CRAS', 'CREAS', 'Conselho Tutelar', 'UBS / Saúde', 'CAPS / CAPSi', 'Escola', 'Defensoria / Justiça', 'Assistência jurídica', 'Outro'],
    STATUS_ENCAMINHAMENTO: { enviado: ['Enviado', 'warn'], atendimento: ['Em atendimento', ''], concluido: ['Concluído', 'ok'], sem_retorno: ['Sem retorno', 'danger'] },
    AREAS_PIA: ['Convivência familiar', 'Escolar', 'Saúde', 'Socioeconômica', 'Desenvolvimento pessoal', 'Proteção / direitos', 'Projeto de vida'],
    COMPETENCIAS: {
      assiduidade: 'Assiduidade e pontualidade', tecnica: 'Habilidade técnica na modalidade', convivencia: 'Convivência e respeito',
      autonomia: 'Autonomia e responsabilidade', escola: 'Desempenho escolar', autoestima: 'Autoestima e confiança', cooperacao: 'Trabalho em equipe'
    },
    MOMENTOS_AVALIACAO: { inicial: 'Inicial', intermediaria: 'Intermediária', final: 'Final' },

    TIPOS_CONTA: { corrente: 'Conta corrente', poupanca: 'Conta poupança', pagamento: 'Conta de pagamento' },
    TIPOS_PIX: { cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Chave aleatória' },

    TIPOS_ATA: {
      ago: 'Assembleia Geral Ordinária', age: 'Assembleia Geral Extraordinária', diretoria: 'Reunião de Diretoria',
      fiscal: 'Conselho Fiscal', consultivo: 'Conselho Consultivo'
    },
    ORGAOS: { diretoria: 'Diretoria', fiscal: 'Conselho Fiscal', consultivo: 'Conselho Consultivo' },
    CATEGORIAS_ASSOCIADO: { fundador: 'Fundador', efetivo: 'Efetivo', contribuinte: 'Contribuinte', honorario: 'Honorário' },

    DOCS_ASSINATURA: {
      matricula: 'Ficha de matrícula e declaração do responsável',
      lgpd: 'Termo de consentimento — LGPD',
      imagem: 'Autorização de uso de imagem e voz',
      emprestimo: 'Termo de empréstimo de bem',
      voluntariado: 'Termo de adesão ao serviço voluntário'
    },

    // Modelos de contrato da equipe. {campos} vêm do cadastro da pessoa. Ponto de partida: a direção deve revisar o texto
    // (o cadastro salvo em Equipe → Modelos de contrato substitui estes). "vinculos" sugere o modelo ao gerar.
    MODELOS_CONTRATO: [
      // Modelo base do Instituto para prestadores (PJ/MEI). Redigido a partir das regras da casa; deve ser revisado por advogado.
      { id: 'mod_base_servicos', nome: 'Prestação de serviços: modelo base do Instituto (PJ / MEI)', vinculos: ['pj'], texto: [
        'CONTRATO DE PRESTAÇÃO DE SERVIÇOS Nº ________', '',
        'Pelo presente instrumento particular, o {instituicao}, doravante CONTRATANTE, e {nome}, inscrito(a) no CPF {cpf} e no CNPJ/MEI nº ______________________, doravante CONTRATADO(A), celebram este contrato de prestação de serviços, regido pelos artigos 593 a 609 do Código Civil Brasileiro e pela Lei Complementar nº 123/2006, no que couber, mediante as cláusulas a seguir.', '',
        'CLÁUSULA 1ª – OBJETO. Prestação de serviços de {cargo} nos projetos: {projetos}, conforme o plano de atividades de cada projeto.', '',
        'CLÁUSULA 2ª – ENTREGAS. O(A) CONTRATADO(A) se obriga, para cada aula ou atividade realizada, a:',
        'a) ministrar a aula ou atividade nos dias definidos na escala do projeto;',
        'b) elaborar o plano de aula;',
        'c) registrar três fotografias da aula, conforme a orientação do CONTRATANTE;',
        'd) elaborar o relatório da aula e o registro de presença dos participantes;',
        'e) concluir os itens das alíneas “b” a “d” no mesmo dia da aula.', '',
        'Parágrafo único. As demandas mensais (planos, relatórios, registros e demais entregas do projeto) devem ser concluídas dentro do prazo fixado pelo CONTRATANTE.', '',
        'CLÁUSULA 3ª – PARTICIPAÇÃO EM EVENTOS. O(A) CONTRATADO(A) se obriga a participar dos eventos realizados pelo CONTRATANTE, cuja data será comunicada com antecedência razoável.', '',
        'CLÁUSULA 4ª – AUSÊNCIAS E REPOSIÇÃO. Se não for possível realizar uma aula na data prevista, o(a) CONTRATADO(A) deverá avisar o CONTRATANTE com antecedência mínima de 48 (quarenta e oito) horas e repor a aula em outro dia previamente acordado.', '',
        'CLÁUSULA 5ª – UNIFORME. O(A) CONTRATADO(A) deverá comparecer às atividades trajado(a) com o uniforme do CONTRATANTE.', '',
        'CLÁUSULA 6ª – REMUNERAÇÃO. O valor mensal é de até {remuneracao} e corresponde às entregas concluídas no mês de referência, na proporção definida pelo CONTRATANTE para cada projeto. Entregas não concluídas no prazo da Cláusula 8ª não são remuneradas. O pagamento será feito sempre no dia 15 do mês seguinte ao da prestação.', '',
        'CLÁUSULA 7ª – NOTA FISCAL. A nota fiscal (ou recibo, quando aplicável) referente ao mês deverá ser enviada ao CONTRATANTE até o dia 10 do mês seguinte. A nota enviada fora do prazo será paga no próximo dia 15 após o envio.', '',
        'CLÁUSULA 8ª – CONFERÊNCIA MENSAL. No início de cada mês, o CONTRATANTE conferirá as entregas do mês anterior. Havendo pendências, o(a) CONTRATADO(A) poderá concluí-las até o dia 10 desse mês. Depois desse prazo, as entregas que continuarem pendentes não serão remuneradas.', '',
        'CLÁUSULA 9ª – AUTONOMIA E INEXISTÊNCIA DE VÍNCULO. A prestação se dá com autonomia técnica e sem vínculo empregatício. Os horários, prazos e exigências previstos neste contrato são condições do serviço contratado e de sua entrega, e não controle de jornada.', '',
        'CLÁUSULA 10ª – SIGILO E PROTEÇÃO DE DADOS. O(A) CONTRATADO(A) manterá sigilo sobre os dados pessoais de alunos, famílias e colaboradores, nos termos da Lei nº 13.709/2018 (LGPD). As imagens de crianças e adolescentes serão usadas somente para fins institucionais, conforme a autorização de imagem dos responsáveis, sendo vedada a publicação em perfis pessoais.', '',
        'CLÁUSULA 11ª – VIGÊNCIA. Este contrato vigora de {inicio} até {termino}, podendo ser renovado por termo aditivo escrito.', '',
        'CLÁUSULA 12ª – RESCISÃO. Qualquer das partes pode rescindir este contrato mediante aviso prévio de 30 (trinta) dias. A inexecução grave das obrigações autoriza a rescisão imediata, por notificação escrita, com pagamento apenas das entregas já concluídas.', '',
        'CLÁUSULA 13ª – TRIBUTOS. O(A) CONTRATADO(A) é responsável pelos seus tributos e obrigações previdenciárias, como MEI ou pessoa jurídica.', '',
        'CLÁUSULA 14ª – USO DE IMAGEM. O(A) CONTRATADO(A) autoriza o CONTRATANTE a usar sua imagem, voz e nome em fotografias, vídeos e materiais institucionais (site, redes sociais, relatórios e prestação de contas), sem ônus, durante a vigência deste contrato e pelo prazo de 5 (cinco) anos após seu término. Fica vedado o uso comercial e qualquer uso que exponha o(a) CONTRATADO(A) a situação vexatória. A autorização pode ser revogada, por escrito, para usos futuros.', '',
        'CLÁUSULA 15ª – MATERIAIS. Planos de aula, relatórios, registros de presença e fotografias produzidos na prestação do serviço pertencem ao CONTRATANTE, que pode usá-los para prestação de contas e divulgação institucional.', '',
        'CLÁUSULA 16ª – SUBSTITUIÇÃO VEDADA. O serviço é pessoal. Não é permitido transferi-lo ou subcontratá-lo a terceiros sem autorização prévia e por escrito do CONTRATANTE.', '',
        'CLÁUSULA 17ª – RESPONSABILIDADE POR DANOS. O(A) CONTRATADO(A) responde pelos danos que causar, por culpa ou dolo, a alunos, materiais ou equipamentos do CONTRATANTE durante a prestação do serviço.', '',
        'CLÁUSULA 18ª – ANTECEDENTES CRIMINAIS. O(A) CONTRATADO(A) apresentará certidão de antecedentes criminais atualizada antes do início das atividades e se compromete a comunicar qualquer fato que altere essa situação.', '',
        'CLÁUSULA 19ª – CÓDIGO DE CONDUTA. O(A) CONTRATADO(A) declara ciência e concordância com as regras internas do CONTRATANTE, inclusive quanto à comunicação com alunos e famílias pelos canais oficiais.', '',
        'CLÁUSULA 20ª – EVENTOS CANCELADOS. Se um evento for cancelado pelo CONTRATANTE, as entregas já realizadas continuam sendo remuneradas, e a participação no evento cancelado não gera pagamento.', '',
        'CLÁUSULA 21ª – DADOS PESSOAIS. O CONTRATANTE é o controlador dos dados pessoais tratados neste contrato, e o(a) CONTRATADO(A) atua como operador, nos termos da Lei nº 13.709/2018 (LGPD), devendo usá-los somente para a finalidade do serviço.', '',
        'CLÁUSULA 22ª – FORO. Fica eleito o foro da comarca do domicílio do CONTRATANTE para dirimir dúvidas deste contrato.', '',
        'Por estarem de acordo, assinam este contrato em duas vias de igual teor.', 'Data: {data}', '',
        'Testemunhas:', '1) Nome: ______________________ CPF: ______________', '2) Nome: ______________________ CPF: ______________'
      ].join('\n') },
      { id: 'mod_pj', nome: 'Prestação de serviços (PJ / MEI)', vinculos: ['pj'], texto: [
        'CONTRATO DE PRESTAÇÃO DE SERVIÇOS', '',
        'Pelo presente instrumento, o {instituicao}, doravante CONTRATANTE, e {nome}, inscrito(a) no CPF {cpf}, doravante CONTRATADO(A), acordam o seguinte:', '',
        '1. Objeto: prestação de serviços como {cargo}, nas atividades dos projetos: {projetos}.',
        '2. Autonomia: o(a) CONTRATADO(A) executa os serviços com autonomia técnica, sem subordinação hierárquica e sem vínculo empregatício com o CONTRATANTE, organizando o próprio tempo dentro da carga combinada de {carga} semanais.',
        '3. Vigência: de {inicio} até {termino}.',
        '4. Remuneração: {remuneracao} por mês, pagos no prazo combinado, mediante nota fiscal ou recibo emitido pelo(a) CONTRATADO(A).',
        '5. Obrigações: executar as atividades com zelo, cumprir as regras de proteção à criança e ao adolescente e manter sigilo sobre os dados dos alunos e das famílias, nos termos da LGPD.',
        '6. Encerramento: qualquer das partes pode encerrar este contrato mediante aviso prévio de 30 dias.',
        '7. Foro: fica eleito o foro da comarca do domicílio do CONTRATANTE para dirimir dúvidas deste contrato.', '',
        'Por estarem de acordo, assinam este contrato em duas vias de igual teor.', 'Data: {data}'
      ].join('\n') },
      { id: 'mod_clt', nome: 'Contrato de trabalho (CLT)', vinculos: ['clt'], texto: [
        'CONTRATO DE TRABALHO', '',
        'Entre o {instituicao}, doravante EMPREGADOR, e {nome}, inscrito(a) no CPF {cpf}, doravante EMPREGADO(A), é celebrado este contrato de trabalho, regido pela Consolidação das Leis do Trabalho (CLT).', '',
        '1. Função: {cargo}, nas atividades dos projetos: {projetos}.',
        '2. Jornada: {carga} semanais, em horário fixado pela coordenação, respeitados os limites legais.',
        '3. Vigência: de {inicio} até {termino}.',
        '4. Remuneração: {remuneracao} por mês, paga conforme a legislação e as normas internas do EMPREGADOR.',
        '5. Demais direitos e deveres: férias, 13º salário e demais direitos previstos na CLT, além das normas internas do Instituto.',
        '6. Sigilo: manter sigilo sobre os dados dos alunos e das famílias, nos termos da LGPD.', '',
        'Por estarem de acordo, assinam este contrato em duas vias de igual teor.', 'Data: {data}'
      ].join('\n') }
    ],

    // Modelos de mensagem do WhatsApp — {campos} são preenchidos automaticamente
    MODELOS_WHATSAPP: {
      falta_alerta: 'Olá, {responsavel}! Aqui é do {org}. 💙 Notamos que {aluno} teve {faltas} faltas em {mes} na turma {turma}. Está tudo bem? A presença é muito importante para o desenvolvimento dele(a). Se houver alguma dificuldade, conte com a gente!',
      falta_desligamento: 'Olá, {responsavel}! Aqui é do {org}. {aluno} chegou a {faltas} faltas em {mes} na turma {turma}. Pela regra do projeto, a partir de 3 faltas a vaga pode ser liberada para outra criança da lista de espera. Precisamos conversar — qual o melhor horário para você?',
      reuniao: 'Olá, {responsavel}! O {org} convida você para a reunião "{titulo}" no dia {data}, às {hora}, em {local}. Sua presença é muito importante! 🙏',
      evento: 'Olá, {responsavel}! {aluno} vai participar de "{titulo}" no dia {data}, às {hora}, em {local}. Contamos com vocês! 🎉',
      mensalidade: 'Olá, {responsavel}! Aqui é do {org}. A contribuição associativa de {competencia} ({valor}) está em aberto desde {vencimento}. Você pode regularizar na secretaria ou por PIX. Obrigado por fazer parte! 💙',
      portal: 'Olá, {responsavel}! Acompanhe {aluno} pelo Portal da Família do {org}: {link}\nMatrícula: {matricula}\nCódigo de acesso: {codigo}\n(Não compartilhe este código.)',
      assinatura: 'Olá, {responsavel}! O {org} enviou documento(s) de {aluno} para você assinar pelo celular: {link}\nLeva menos de 2 minutos. 📝',
      aniv_aluno: 'Olá, {responsavel}! Hoje é um dia especial: {aluno} completa {idade} anos! 🎉 Toda a equipe do {org} deseja muitas felicidades, saúde e conquistas. Parabéns! 🎂💙',
      aniv_equipe: 'Parabéns, {nome}! 🎉 Toda a equipe do {org} deseja um feliz aniversário, muita saúde e alegria. Obrigado por fazer parte desta história! 🎂',
      aniv_voluntario: 'Feliz aniversário, {nome}! 🎉 Seu trabalho voluntário transforma vidas no {org}. Que seu novo ciclo seja cheio de alegria! 🎂💙',
      aniv_associado: 'Olá, {nome}! O {org} deseja um feliz aniversário! 🎉 Obrigado por caminhar com a gente como associado(a). 🎂',
      agradecimento_doacao: 'Olá, {nome}! 💙 Recebemos sua doação de {valor} para {destino}. Muito obrigado! Graças a pessoas como você, crianças e adolescentes do {org} têm acesso a cultura, esporte e educação. Seu recibo: {recibo}.',
      lembrete_recorrente: 'Olá, {nome}! Obrigado por ser doador(a) mensal do {org}. 💙 Segue o Pix para a doação deste mês ({valor}): {pix}\nSe preferir pausar, é só responder esta mensagem.',
      aniv_doador:'Feliz aniversário, {nome}! 🎉 O {org} agradece por apoiar nossas crianças e adolescentes. Desejamos um ano cheio de alegria! 🎂💙',
      aniv_patrocinador:'Olá, {nome}! Hoje celebramos {anos} de parceria com o {org}! 🎉 Graças ao seu apoio, crianças e adolescentes têm acesso a cultura, esporte e educação. Muito obrigado! 💙'
    },

    // Triagem socioeconômica (pontuação transparente — ajustável em Configurações futuramente)
    SALARIO_MINIMO: 1412,
    TRIAGEM: {
      renda: [{ ate: 0.25, pts: 30, txt: 'Renda per capita até ¼ do salário mínimo' }, { ate: 0.5, pts: 20, txt: 'Renda per capita até ½ salário mínimo' }, { ate: 1, pts: 10, txt: 'Renda per capita até 1 salário mínimo' }],
      cadunico: { pts: 10, txt: 'Família inscrita no CadÚnico' },
      beneficio: { pts: 5, txt: 'Recebe benefício social' },
      escola_publica: { pts: 10, txt: 'Estuda em escola pública' },
      encaminhamento: { pts: 10, txt: 'Encaminhado pela rede (CRAS, CREAS, Conselho Tutelar, escola, UBS)' },
      espera_mes: { pts: 1, max: 12, txt: '+1 ponto por mês de espera (máx. 12)' },
      vulnerabilidades: {
        monoparental: { pts: 5, txt: 'Família monoparental' },
        desemprego: { pts: 5, txt: 'Responsável desempregado' },
        inseguranca_alimentar: { pts: 10, txt: 'Insegurança alimentar' },
        pcd: { pts: 10, txt: 'Pessoa com deficiência na família' },
        violencia: { pts: 15, txt: 'Violência doméstica / medida protetiva' },
        trabalho_infantil: { pts: 15, txt: 'Risco de trabalho infantil' },
        acolhimento: { pts: 15, txt: 'Situação de rua, abrigo ou acolhimento' },
        evasao_escolar: { pts: 10, txt: 'Risco de evasão escolar' }
      }
    },
    ENCAMINHAMENTOS: ['', 'CRAS', 'CREAS', 'Conselho Tutelar', 'Escola', 'UBS / Saúde', 'Outro'],

    TIPOS_CERTIFICADO: {
      conclusao: { nome: 'Conclusão de curso / turma', cor: '#2563eb' },
      participacao: { nome: 'Participação em evento', cor: '#8b5cf6' },
      voluntariado: { nome: 'Trabalho voluntário', cor: '#10b981' },
      destaque: { nome: 'Mérito / destaque', cor: '#f59e0b' },
      outro: { nome: 'Outro', cor: '#64748b' }
    },

    TIPOS_DOACAO: { dinheiro: 'Dinheiro', bens: 'Bens / materiais', servicos: 'Serviços' },
    FORMAS_PAGTO: ['PIX', 'Transferência', 'Boleto', 'Cartão', 'Dinheiro (espécie)', 'Débito automático'],

    PERGUNTAS_PADRAO: {
      familias: [
        { tipo: 'nps', texto: 'De 0 a 10, quanto você recomendaria o Instituto a outra família?' },
        { tipo: 'escala', texto: 'Satisfação com as aulas e atividades' },
        { tipo: 'escala', texto: 'Atendimento da equipe e comunicação com a família' },
        { tipo: 'escala', texto: 'Percebeu mudança positiva no comportamento ou na escola do seu filho(a)?' },
        { tipo: 'texto', texto: 'Sugestões ou comentários' }
      ],
      alunos: [
        { tipo: 'escala', texto: 'O quanto você gosta das aulas?' },
        { tipo: 'escala', texto: 'Você se sente acolhido(a) pelos professores e colegas?' },
        { tipo: 'sim_nao', texto: 'Você aprendeu algo novo este ano?' },
        { tipo: 'nps', texto: 'De 0 a 10, quanto você indicaria o Instituto para um amigo?' },
        { tipo: 'texto', texto: 'O que podemos melhorar?' }
      ]
    },

    CATEGORIAS_PAT: {
      informatica: { nome: 'Informática', icon: 'grid', cor: '#2563eb' },
      climatizacao: { nome: 'Climatização', icon: 'sun', cor: '#0891b2' },
      eletrodomestico: { nome: 'Eletrodomésticos', icon: 'home', cor: '#64748b' },
      audio_video: { nome: 'Áudio e vídeo', icon: 'mic', cor: '#7c3aed' },
      instrumento: { nome: 'Instrumentos musicais', icon: 'music', cor: '#8b5cf6' },
      esportivo: { nome: 'Material esportivo', icon: 'ball', cor: '#f97316' },
      jardinagem: { nome: 'Ferramentas e jardinagem', icon: 'leaf', cor: '#10b981' },
      mobiliario: { nome: 'Mobiliário', icon: 'building', cor: '#a16207' },
      outro: { nome: 'Outros', icon: 'more', cor: '#475569' }
    },

    // Origem do recurso de bens que não vieram de projeto (ampliável pelo +)
    ORIGENS_PAT: { doacao: 'Doação', proprio: 'Recursos próprios' },
    ESTADOS_PAT: { novo: 'Novo', bom: 'Bom', regular: 'Regular', ruim: 'Ruim', inservivel: 'Inservível' },

    SITUACAO_PAT: {
      ativo: { nome: 'Em uso', cls: 'ok' },
      manutencao: { nome: 'Em manutenção', cls: 'warn' },
      baixado: { nome: 'Baixado', cls: 'neutral' }
    },

    TIPOS_TOMADOR: { aluno: 'Aluno(a)', colaborador: 'Colaborador(a)', terceiro: 'Terceiro (pessoa ou instituição)' },

    STATUS_ALUNO: {
      ativo: { nome: 'Ativo', cls: 'ok' },
      espera: { nome: 'Lista de espera', cls: 'neutral' },
      inativo: { nome: 'Inativo', cls: 'warn' },
      desligado: { nome: 'Desligado', cls: 'danger' }
    },

    TIPOS_CALENDARIO: {
      feriado: { nome: 'Feriado', cor: '#ef4444' },
      recesso: { nome: 'Recesso', cor: '#f59e0b' },
      marco: { nome: 'Marco', cor: '#2563eb' },
      reuniao: { nome: 'Reunião', cor: '#8b5cf6' }
    },

    // Paradas da van (as mesmas do mapa do app)
    // Mesmos nomes das paradas da rota da van no app (app/js/rota.js, rota grama-sede)
    PONTOS_VAN: ['Pracinha da Grama', 'Escola Idolino (Grama)', 'INSS', 'Rodoviária de Afonso Cláudio', 'Comercial Humberto (antiga banca de revistas)', 'Banco do Brasil', 'Igreja Maranata', 'Pousada Pingos (São Vicente)', 'Praça do São Vicente', 'Igreja Católica (São Vicente)', 'Comercial Delpupo', 'Rotatória do Campo 20 (Mercearia Ideal)', 'Bar Castanheira', 'Bar do Ademir'],

    CORES_PROJETO: ['#8b5cf6', '#2563eb', '#0891b2', '#10b981', '#65a30d', '#eab308', '#f97316', '#ef4444', '#ec4899', '#9f1239', '#92400e', '#475569'],

    STATUS_PROJETO: {
      planejamento: { nome: 'Em planejamento', cls: 'neutral' },
      execucao: { nome: 'Em execução', cls: 'ok' },
      prestacao: { nome: 'Prestação de contas', cls: 'warn' },
      encerrado: { nome: 'Encerrado', cls: 'neutral' }
    },

    FONTES: {
      publica_federal: 'Recurso público federal',
      publica_estadual: 'Recurso público estadual',
      publica_municipal: 'Recurso público municipal',
      lei_incentivo: 'Lei de incentivo fiscal',
      emenda: 'Emenda parlamentar',
      privada: 'Recurso privado / doação',
      propria: 'Recursos próprios'
    },

    TIPOS_EVENTO: {
      evento: { nome: 'Evento', cor: '#2563eb', icon: 'star' },
      apresentacao: { nome: 'Apresentação', cor: '#8b5cf6', icon: 'music' },
      campeonato: { nome: 'Campeonato', cor: '#f97316', icon: 'trophy' },
      masterclass: { nome: 'Masterclass', cor: '#0891b2', icon: 'mic' },
      participacao: { nome: 'Participação externa', cor: '#059669', icon: 'flag' },
      acao: { nome: 'Ação social', cor: '#ec4899', icon: 'heart' }
    },

    TIPOS_OCORRENCIA: {
      advertencia: { nome: 'Advertência', cls: 'danger', icon: 'alert' },
      ocorrencia: { nome: 'Ocorrência', cls: 'warn', icon: 'info' },
      elogio: { nome: 'Elogio / destaque', cls: 'ok', icon: 'award' },
      atendimento: { nome: 'Atendimento social', cls: 'neutral', icon: 'heart' }
    },

    MOTIVOS_SAIDA: ['Desistência', 'Excesso de faltas', 'Mudança de endereço', 'Conflito de horário escolar', 'Transferência de turma', 'Questões de saúde', 'Idade fora da faixa', 'Outro'],

    DIAS_SEMANA: [{ v: 1, n: 'Seg' }, { v: 2, n: 'Ter' }, { v: 3, n: 'Qua' }, { v: 4, n: 'Qui' }, { v: 5, n: 'Sex' }, { v: 6, n: 'Sáb' }, { v: 0, n: 'Dom' }],

    // Checklist que todo evento começa tendo (cada evento pode incluir, editar e excluir itens)
    CHECKLIST_EVENTO: [
      'Data, horário e local confirmados com a organização do evento',
      'Transporte contratado e confirmado (veículo, motorista e horários)',
      'Lista final de alunos participantes e telefone dos responsáveis',
      'Autorizações de viagem assinadas por todos os menores de idade',
      'Documento com foto de cada aluno',
      'Uniforme completo conferido (camisa do Instituto, calça e sapato fechado)',
      'Instrumentos, estantes, partituras e acessórios conferidos',
      'Passagem de som / estrutura do palco combinada com a organização',
      'Alimentação e água garantidas (almoço/lanche)',
      'Kit de primeiros socorros e lista de alergias e medicações dos alunos',
      'Responsáveis e acompanhantes da viagem definidos',
      'Aviso no grupo oficial com horário de saída e de retorno',
      'Autorização de uso de imagem conferida antes de publicar fotos',
      'Retorno: avisar aos responsáveis o horário previsto de chegada'
    ],

    // Alimentação no evento
    ALIMENTACAO_EVENTO: { cedida: 'Cedida (sem custo para o aluno)', aluno: 'Por conta do aluno', nao_ha: 'Não haverá refeição (evento curto)' },

    // Textos padrão da autorização de viagem (editáveis em cada evento). {data} vira a data do evento.
    AUTORIZACAO_VIAGEM: {
      responsaveis: 'o Presidente e Maestro do Instituto, Marcelo Dutra Coutinho, (27) 99628-6330, o Assistente Administrativo Marcelo Silva Ferreira e a Secretária Juliete Fernandes, que acompanharão os alunos durante o percurso e nas atividades programadas.',
      compromisso: 'Como responsável pelo(a) aluno(a), você se compromete a buscá-lo(a) no respectivo ponto de embarque no horário avisado do dia {data}, acompanhando as atualizações enviadas no grupo oficial. O(A) aluno(a) deve estar 100% uniformizado(a): camisa do Instituto, calça e sapato fechado. Fica ciente, ainda, de que o Instituto Cultural das Montanhas e os responsáveis pela viagem não se responsabilizam por quaisquer situações decorrentes de o(a) aluno(a) permanecer sozinho(a) no ponto de retorno.',
      lembretes: 'Autorização de viagem assinada pelo responsável (OBRIGATÓRIO)\nDocumento pessoal com foto (OBRIGATÓRIO)\nLevar roupa de frio, roupa extra, toalha de rosto e remédios essenciais (dor de cabeça e febre)\nTomar ANTES DE SAIR DE CASA remédio de enjoo e levar para a volta (caso passe mal)\nGarrafinha de água e/ou dinheiro para alimentação extra, se achar necessário'
    },

    // Regra de assiduidade (configurável em Configurações)
    ASSIDUIDADE: { alerta: 2, desligamento: 3, periodo: 'mes' }
  };

  // ---------- Permissões: catálogo, grupos e ajustes por usuário ----------
  // Cada usuário tem o padrão do perfil + "permissoes": { extra: [...], bloqueadas: [...] } (liberadas ou bloqueadas só para ele)
  ICM.C.PERM_GRUPOS = [
    { nome: 'Alunos e atendimento social', icon: 'users', itens: [
      ['alunos.ver_todos', 'Ver todos os alunos', 'Sem isso, vê só os alunos das próprias turmas'],
      ['alunos.editar', 'Matricular e editar alunos', 'Cadastro completo, inclusive dados sensíveis'],
      ['alunos.sensivel', 'Ver dados sociais, financeiros e de saúde', 'CPF, renda, moradores da casa, saúde completa, endereço'],
      ['alunos.excluir', 'Excluir cadastro de aluno', 'Exclusão definitiva, com motivo obrigatório registrado na auditoria'],
      ['turmas.alunos', 'Incluir e retirar alunos das turmas', ''],
      ['espera.gerir', 'Lista de espera e triagem', ''],
      ['social.gerir', 'Acompanhamento social (PIA, encaminhamentos, pareceres)', '']] },
    { nome: 'Pedagógico', icon: 'school', itens: [
      ['projetos.editar', 'Criar e editar projetos', ''],
      ['turmas.editar', 'Criar e editar turmas', ''],
      ['aulas.registrar', 'Registrar aulas, chamada e fotos', ''],
      ['avaliacoes.registrar', 'Avaliar a evolução dos alunos', ''],
      ['ocorrencias.registrar', 'Registrar ocorrências', ''],
      ['pedagogico.gestao', 'Gestão pedagógica (planos, conferências, cronograma)', ''],
      ['calendario.editar', 'Editar o calendário letivo', ''],
      ['relatorios.gerais', 'Relatórios de projeto e da instituição', '']] },
    { nome: 'Comunidade e comunicação', icon: 'heart', itens: [
      ['eventos.editar', 'Criar e editar eventos', ''],
      ['reunioes.gerir', 'Reuniões de pais (presença e ata)', ''],
      ['voluntarios.gerir', 'Voluntários e horas', ''],
      ['certificados.emitir', 'Emitir e revogar certificados', ''],
      ['pesquisas.gerir', 'Pesquisas de satisfação', ''],
      ['avisos.enviar', 'Enviar avisos às famílias (WhatsApp)', ''],
      ['avisos.modelos', 'Editar modelos de aviso', ''],
      ['assinaturas.solicitar', 'Pedir assinaturas de termos', ''],
      ['chat.grupos', 'Criar grupos no chat', '']] },
    { nome: 'Recursos, estoque e compras', icon: 'layers', itens: [
      ['patrimonio.editar', 'Cadastrar bens, baixa e manutenção', ''],
      ['patrimonio.emprestar', 'Emprestar e receber bens', ''],
      ['patrimonio.valores', 'Ver valores e notas fiscais do patrimônio', ''],
      ['agenda.reservar', 'Reservar espaços e insumos', ''],
      ['agenda.gerir', 'Cadastrar espaços e insumos', ''],
      ['estoque.ver', 'Ver o estoque', ''],
      ['estoque.movimentar', 'Dar entrada e saída no estoque', ''],
      ['estoque.editar', 'Cadastrar itens do estoque', ''],
      ['compras.solicitar', 'Pedir compras', ''],
      ['compras.cotar', 'Cotar compras e cadastrar fornecedores', ''],
      ['compras.aprovar', 'Aprovar compras', '']] },
    { nome: 'Financeiro e captação', icon: 'wallet', itens: [
      ['financeiro.ver', 'Ver o financeiro', ''],
      ['financeiro.lancar', 'Lançar receitas e despesas', ''],
      ['financeiro.aprovar', 'Aprovar pagamentos e orçamentos', ''],
      ['bolsas.gerir', 'Bolsistas, monitores e aprendizes (cadastro e folha)', ''],
      ['bolsas.aprovar', 'Aprovar a folha de bolsas', ''],
      ['doadores.gerir', 'Doadores, doações e recibos', ''],
      ['associados.gerir', 'Associados e mensalidades', ''],
      ['campanhas.gerir', 'Campanhas de arrecadação', '']] },
    { nome: 'Equipe e instituição', icon: 'building', itens: [
      ['equipe.gerir', 'Equipe (cadastro dos colaboradores)', ''],
      ['equipe.assinaturas', 'Assinaturas da equipe', ''],
      ['equipe.salarios', 'Salários e conta bancária da equipe', ''],
      ['docinst.ver', 'Ver documentos da instituição', ''],
      ['docinst.gerir', 'Gerenciar documentos da instituição', ''],
      ['governanca.ver', 'Ver governança (atas, mandatos, estatuto)', ''],
      ['governanca.gerir', 'Gerenciar governança', '']] },
    { nome: 'Sistema', icon: 'shield', itens: [
      ['listas.editar', 'Editar listas do sistema', ''],
      ['importar.dados', 'Importar planilhas', ''],
      ['backup.exportar', 'Exportar cópia dos dados', ''],
      ['usuarios.gerenciar', 'Usuários, permissões e configurações', ''],
      ['auditoria.ver', 'Ver auditoria', ''],
      ['privacidade.gerir', 'Privacidade (LGPD)', '']] }
  ];
  // Só valem pelo perfil (o banco confere o perfil direto): não dá para liberar nem bloquear por usuário
  ICM.C.PERM_SO_PERFIL = new Set(['usuarios.gerenciar', 'auditoria.ver', 'privacidade.gerir', 'backup.exportar', 'equipe.salarios', 'importar.dados', 'listas.editar', 'avisos.modelos']);
  // Uma permissão só vale se as que ela precisa também valerem
  ICM.C.PERM_DEPENDE = {
    'alunos.editar': ['alunos.ver_todos', 'alunos.sensivel'], 'social.gerir': ['alunos.sensivel'],
    'financeiro.lancar': ['financeiro.ver'], 'financeiro.aprovar': ['financeiro.ver'],
    'estoque.movimentar': ['estoque.ver'], 'estoque.editar': ['estoque.ver'],
    'docinst.gerir': ['docinst.ver'], 'governanca.gerir': ['governanca.ver'], 'agenda.gerir': ['agenda.reservar'],
    'compras.aprovar': ['compras.cotar'], 'bolsas.aprovar': ['bolsas.gerir']
  };
  ICM.C.permNome = k => { for (const g of ICM.C.PERM_GRUPOS) { const i = g.itens.find(x => x[0] === k); if (i) return i[1]; } return k; };
  // Vale para o usuário? perfil + liberadas − bloqueadas, e as dependências
  ICM.C.temPerm = function temPerm(u, perm, vis) {
    if (!u) return false;
    const roles = ICM.C.PERMISSOES[perm]; if (!roles) return false;
    const p = u.permissoes || {}, so = ICM.C.PERM_SO_PERFIL.has(perm);
    if (!so && (p.bloqueadas || []).includes(perm)) return false;
    if (!roles.includes(u.papel) && (so || !(p.extra || []).includes(perm))) return false;
    vis = vis || new Set(); if (vis.has(perm)) return true; vis.add(perm);
    return (ICM.C.PERM_DEPENDE[perm] || []).every(d => temPerm(u, d, vis));
  };
})();
