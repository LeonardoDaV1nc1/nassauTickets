import { relatorioService } from '../services/relatorioService.js';

export const relatorioController = {
  gerar(req, res) {
    try {
      const { periodo = 'diario', data } = req.query;
      const relatorio = relatorioService.gerarRelatorio(periodo, data);
      return res.json({
        sucesso: true,
        dados: relatorio,
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },
};
