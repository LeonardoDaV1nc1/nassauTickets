import { db } from '../database/db.js';
import { PERFIS } from '../constants/rules.js';

class AuthService {
  login(login, senha, guicheEscolhido) {
    if (!login || !senha) {
      throw new Error('Informe o login e a senha.');
    }

    const data = db.getData();
    const usuario = data.usuarios.find(
      (u) => u.login.toLowerCase() === login.trim().toLowerCase() && u.ativo
    );

    if (!usuario || usuario.senha !== senha.trim()) {
      throw new Error('Credenciais inválidas. Verifique usuário e senha.');
    }

    const guiche = guicheEscolhido ? Number(guicheEscolhido) : (usuario.guichePadrao || 1);

    return {
      token: `token-${usuario.id}-${Date.now()}`,
      usuario: {
        id: usuario.id,
        login: usuario.login,
        nome: usuario.nome,
        papel: usuario.papel,
        isGestor: usuario.papel === PERFIS.GESTOR,
        guiche,
      },
    };
  }

  listarGuiches() {
    return db.getData().guiches.filter((g) => g.ativo);
  }
}

export const authService = new AuthService();
