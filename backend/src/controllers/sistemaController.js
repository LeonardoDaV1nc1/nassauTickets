import { horarioService } from '../services/horarioService.js';
import { db } from '../database/db.js';

export const sistemaController = {
  status(req, res) {
    const statusExpediente = horarioService.getStatusExpediente();
    const data = db.getData();
    return res.json({
      sucesso: true,
      sistema: 'nassauTickets API - Laboratório de Análises Clínicas',
      status: 'ONLINE',
      versao: '2.0.0',
      expediente: statusExpediente,
      estatisticasRapidas: {
        totalSenhas: data.senhas.length,
        totalAguardando: data.senhas.filter((s) => s.status === 'AGUARDANDO').length,
        totalAtendidas: data.senhas.filter((s) => s.status === 'ATENDIDA').length,
      },
    });
  },

  definirHorarioSimulado(req, res) {
    try {
      const { isoStringOuNull } = req.body;
      const resultado = horarioService.setHorarioSimulado(isoStringOuNull);
      return res.json({
        sucesso: true,
        mensagem: isoStringOuNull
          ? `Horário simulado definido para: ${isoStringOuNull}`
          : 'Horário simulado desativado (usando horário real do relógio).',
        dados: resultado,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  resetarDados(req, res) {
    try {
      db.reset();
      return res.json({
        sucesso: true,
        mensagem: 'Banco de dados reiniciado para os valores padrão de teste com sucesso.',
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },
};
