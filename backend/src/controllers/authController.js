import { authService } from '../services/authService.js';

export const authController = {
  login(req, res) {
    try {
      const { login, senha, guiche } = req.body;
      const sessao = authService.login(login, senha, guiche);
      return res.json({
        sucesso: true,
        mensagem: 'Login realizado com sucesso!',
        dados: sessao,
      });
    } catch (err) {
      return res.status(401).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },

  listarGuiches(req, res) {
    try {
      const guiches = authService.listarGuiches();
      return res.json({
        sucesso: true,
        dados: guiches,
      });
    } catch (err) {
      return res.status(500).json({
        sucesso: false,
        erro: err.message,
      });
    }
  },
};
