import { senhaService } from '../services/senhaService.js';

export const senhaController = {
  async emitir(req, res) {
    try {
      const { tipo } = req.body;
      const senha = await senhaService.emitirSenha(tipo);
      return res.status(201).json({
        sucesso: true,
        mensagem: 'Senha emitida com sucesso!',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async chamarProxima(req, res) {
    try {
      const { guiche, atendenteId, atendenteNome } = req.body;
      const senha = await senhaService.chamarProxima(guiche, atendenteId, atendenteNome);
      return res.json({
        sucesso: true,
        mensagem: 'Próxima senha chamada com sucesso!',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async chamarNovamente(req, res) {
    try {
      const { id } = req.params;
      const { guiche, atendenteId, atendenteNome } = req.body;
      const senha = await senhaService.chamarNovamente(id, guiche, atendenteId, atendenteNome);
      return res.json({
        sucesso: true,
        mensagem: 'Senha rechamada (última chamada)!',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async iniciarAtendimento(req, res) {
    try {
      const { id } = req.params;
      const { atendenteId } = req.body;
      const senha = await senhaService.iniciarAtendimento(id, atendenteId);
      return res.json({
        sucesso: true,
        mensagem: 'Atendimento iniciado com sucesso!',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async encerrarAtendimento(req, res) {
    try {
      const { id } = req.params;
      const { atendenteId } = req.body;
      const senha = await senhaService.encerrarAtendimento(id, atendenteId);
      return res.json({
        sucesso: true,
        mensagem: 'Atendimento concluído e arquivado!',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async registrarNaoComparecimento(req, res) {
    try {
      const { id } = req.params;
      const { atendenteId } = req.body;
      const senha = await senhaService.registrarNaoComparecimento(id, atendenteId);
      return res.json({
        sucesso: true,
        mensagem: 'Senha marcada como NÃO COMPARECEU após 2 chamadas.',
        dados: senha,
      });
    } catch (err) {
      return res.status(400).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  obterPainel(req, res) {
    try {
      const painel = senhaService.obterPainelChamadas();
      return res.json({
        sucesso: true,
        dados: painel,
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  obterStatusAtendente(req, res) {
    try {
      const { guiche } = req.params;
      const { atendenteId } = req.query;
      const status = senhaService.obterStatusAtendente(guiche, atendenteId);
      return res.json({
        sucesso: true,
        dados: status,
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  async encerrarExpediente(req, res) {
    try {
      const resultado = await senhaService.encerrarExpediente();
      return res.json({
        sucesso: true,
        dados: resultado,
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },
};
