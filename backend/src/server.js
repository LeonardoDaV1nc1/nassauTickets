import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api.js';

const app = express();
const PORT = process.env.PORT || 8080;

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json());

// Logger de requisições simples
app.use((req, res, next) => {
  const timestamp = new Date().toISOString().substring(11, 19);
  // Não polui logs para chamadas repetitivas de polling
  if (!req.url.includes('/senhas/painel') && !req.url.includes('/sistema/status')) {
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
  }
  next();
});

// Rotas da API
app.use('/api', apiRouter);

// Rota raiz informativa
app.get('/', (req, res) => {
  res.json({
    nome: 'nassauTickets API - Sistema de Controle de Atendimento para Laboratório de Análises Clínicas',
    versao: '2.0.0',
    documentacao: '/api/sistema/status',
    rotasPrincipais: {
      totemEmissao: 'POST /api/senhas/emitir',
      painelTv: 'GET /api/senhas/painel',
      atendenteChamar: 'POST /api/senhas/chamar',
      relatoriosGestor: 'GET /api/relatorios?periodo=diario',
      statusExpediente: 'GET /api/sistema/status',
    },
  });
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  console.error('[ERRO INTERNO]', err);
  res.status(500).json({
    sucesso: false,
    erro: 'Ocorreu um erro interno no servidor.',
    detalhes: err.message,
  });
});

// Inicia servidor apenas se não for chamado por módulo de testes
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`🚀 Servidor nassauTickets rodando na porta ${PORT}`);
    console.log(`📡 URL Base: http://localhost:${PORT}`);
    console.log(`🧪 Status & Expediente: http://localhost:${PORT}/api/sistema/status`);
    console.log(`=======================================================`);
  });
}

export default app;
