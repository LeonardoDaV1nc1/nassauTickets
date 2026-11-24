export const TIPOS_SENHA = {
  SP: {
    codigo: 'SP',
    nome: 'Senha Prioritária',
    descricao: 'Maior prioridade: idosos, gestantes, PCDs, etc.',
    tmReferenciaMinutos: 15,
    tmVariacaoMinutos: 5, // Variação aleatória de até 5 minutos para mais ou menos [10 a 20 min]
  },
  SE: {
    codigo: 'SE',
    nome: 'Retirada de Exames',
    descricao: 'Prioridade operacional especial para entrega rápida de resultados',
    tmReferenciaMinutos: 2, // TM < 2 min: 95% em torno de 1 min, 5% em torno de 5 min
    tmPadrao95Pct: 1,
    tmExcecao5Pct: 5,
  },
  SG: {
    codigo: 'SG',
    nome: 'Senha Geral',
    descricao: 'Atendimento convencional de exames e cadastros',
    tmReferenciaMinutos: 5,
    tmVariacaoMinutos: 3, // Variação de até 3 minutos para mais ou menos [2 a 8 min]
  },
};

export const STATUS_SENHA = {
  EMITIDA: 'EMITIDA',
  AGUARDANDO: 'AGUARDANDO',
  CHAMADA: 'CHAMADA',
  CHAMADA_NOVAMENTE: 'CHAMADA_NOVAMENTE',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  ATENDIDA: 'ATENDIDA',
  NAO_COMPARECEU: 'NAO_COMPARECEU',
  DESCARTADA: 'DESCARTADA', // Senhas restantes na fila descartadas ao encerrar expediente
};

export const PERFIS = {
  CLIENTE: 'CLIENTE',
  ATENDENTE: 'ATENDENTE',
  GESTOR: 'GESTOR',
};

export const EXPEDIENTE = {
  HORA_INICIO: 7,
  HORA_FIM: 17,
};

export const TRANSIÇÕES_VALIDAS = {
  [STATUS_SENHA.EMITIDA]: [STATUS_SENHA.AGUARDANDO],
  [STATUS_SENHA.AGUARDANDO]: [STATUS_SENHA.CHAMADA, STATUS_SENHA.DESCARTADA],
  [STATUS_SENHA.CHAMADA]: [STATUS_SENHA.CHAMADA_NOVAMENTE, STATUS_SENHA.EM_ATENDIMENTO, STATUS_SENHA.NAO_COMPARECEU],
  [STATUS_SENHA.CHAMADA_NOVAMENTE]: [STATUS_SENHA.EM_ATENDIMENTO, STATUS_SENHA.NAO_COMPARECEU],
  [STATUS_SENHA.EM_ATENDIMENTO]: [STATUS_SENHA.ATENDIDA],
  [STATUS_SENHA.ATENDIDA]: [],
  [STATUS_SENHA.NAO_COMPARECEU]: [],
  [STATUS_SENHA.DESCARTADA]: [],
};
