import { Router } from 'express';
import { senhaController } from '../controllers/senhaController.js';
import { relatorioController } from '../controllers/relatorioController.js';
import { authController } from '../controllers/authController.js';
import { sistemaController } from '../controllers/sistemaController.js';

const router = Router();

// 1. Rotas de Sistema / Saúde / Expediente
router.get('/sistema/status', sistemaController.status);
router.post('/sistema/horario-simulado', sistemaController.definirHorarioSimulado);
router.post('/sistema/reset', sistemaController.resetarDados);

// 2. Rotas de Autenticação / AA
router.post('/auth/login', authController.login);
router.get('/auth/guiches', authController.listarGuiches);

// 3. Rotas de Senhas (Totem AC e Painel AC)
router.post('/senhas/emitir', senhaController.emitir);
router.get('/senhas/painel', senhaController.obterPainel);

// 4. Rotas de Atendimento (Guichê AA)
router.post('/senhas/chamar', senhaController.chamarProxima);
router.post('/senhas/:id/chamar-novamente', senhaController.chamarNovamente);
router.post('/senhas/:id/iniciar', senhaController.iniciarAtendimento);
router.post('/senhas/:id/encerrar', senhaController.encerrarAtendimento);
router.post('/senhas/:id/nao-compareceu', senhaController.registrarNaoComparecimento);
router.get('/senhas/atendente/guiche/:guiche', senhaController.obterStatusAtendente);
router.post('/senhas/expediente/encerrar', senhaController.encerrarExpediente);

// 5. Rotas de Relatórios (AA Gestor)
router.get('/relatorios', relatorioController.gerar);

export default router;
