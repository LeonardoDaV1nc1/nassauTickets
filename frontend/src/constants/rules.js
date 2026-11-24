export const TIPOS_SENHA = {
  SP: {
    codigo: 'SP',
    nome: 'Prioritária (SP)',
    descricao: 'Idosos (60+), gestantes, lactantes, pessoas com deficiência e pessoas com crianças de colo.',
    cor: '#D97706', // Âmbar forte
    corFundo: '#FEF3C7',
    badge: 'PRIORITÁRIA',
    tmEsperado: '15 min (± 5 min)',
  },
  SE: {
    codigo: 'SE',
    nome: 'Retirada de Exames (SE)',
    descricao: 'Entrega rápida de laudos e resultados laboratoriais prontos.',
    cor: '#2563EB', // Azul royal
    corFundo: '#DBEAFE',
    badge: 'RETIRADA DE EXAMES',
    tmEsperado: '< 2 min (~1 min em 95%)',
  },
  SG: {
    codigo: 'SG',
    nome: 'Geral (SG)',
    descricao: 'Atendimento convencional, abertura de cadastros e triagem para coletas de análises clínicas.',
    cor: '#059669', // Verde esmeralda
    corFundo: '#D1FAE5',
    badge: 'GERAL',
    tmEsperado: '5 min (± 3 min)',
  },
};

export const STATUS_SENHA = {
  EMITIDA: { rotulo: 'Emitida', cor: '#6B7280', fundo: '#F3F4F6' },
  AGUARDANDO: { rotulo: 'Aguardando', cor: '#3B82F6', fundo: '#EFF6FF' },
  CHAMADA: { rotulo: 'Chamada (1ª vez)', cor: '#F59E0B', fundo: '#FEF3C7' },
  CHAMADA_NOVAMENTE: { rotulo: 'Última Chamada (2ª vez)', cor: '#DC2626', fundo: '#FEE2E2' },
  EM_ATENDIMENTO: { rotulo: 'Em Atendimento', cor: '#8B5CF6', fundo: '#EDE9FE' },
  ATENDIDA: { rotulo: 'Concluída / Atendida', cor: '#10B981', fundo: '#D1FAE5' },
  NAO_COMPARECEU: { rotulo: 'Não Compareceu', cor: '#6B7280', fundo: '#E5E7EB' },
  DESCARTADA: { rotulo: 'Descartada (Fim Expediente)', cor: '#9CA3AF', fundo: '#F3F4F6' },
};
