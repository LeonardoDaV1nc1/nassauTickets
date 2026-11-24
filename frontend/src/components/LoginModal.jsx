import React, { useState } from 'react';
import { api } from '../services/api.js';

export default function LoginModal({ isOpen, onClose, onLoginSucesso }) {
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [guiche, setGuiche] = useState(1);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCarregando(true);
    setErro(null);

    try {
      const res = await api.login(login, senha, guiche);
      if (res?.dados?.usuario) {
        onLoginSucesso(res.dados.usuario);
        onClose();
      }
    } catch (err) {
      setErro(err.message || 'Falha ao autenticar.');
    } finally {
      setCarregando(false);
    }
  };

  const preencherDemo = (user, pass, g) => {
    setLogin(user);
    setSenha(pass);
    setGuiche(g);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Autenticação de Agente (AA)</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {erro && (
            <div className="alert-box error mb-3">
              <span>{erro}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="login-input">Usuário / Login:</label>
            <input
              id="login-input"
              type="text"
              className="form-input"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="Ex: atendente1 ou gestor"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="senha-input">Senha:</label>
            <input
              id="senha-input"
              type="password"
              className="form-input"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="guiche-select">Guichê de Atuação:</label>
            <select
              id="guiche-select"
              className="form-input"
              value={guiche}
              onChange={(e) => setGuiche(Number(e.target.value))}
            >
              <option value={1}>Guichê 01 - Coleta e Triagem</option>
              <option value={2}>Guichê 02 - Coleta e Triagem</option>
              <option value={3}>Guichê 03 - Retirada e Cadastro</option>
              <option value={4}>Guichê 04 - Atendimento Geral</option>
            </select>
          </div>

          {/* Atalhos Rápidos para Avaliação e Demonstração */}
          <div className="demo-credentials-box">
            <span>Acesso Rápido para Avaliação:</span>
            <div className="demo-buttons">
              <button
                type="button"
                className="btn-demo"
                onClick={() => preencherDemo('atendente1', '123', 1)}
              >
                Atendente 1 (G1)
              </button>
              <button
                type="button"
                className="btn-demo"
                onClick={() => preencherDemo('atendente2', '123', 2)}
              >
                Atendente 2 (G2)
              </button>
              <button
                type="button"
                className="btn-demo btn-demo-gestor"
                onClick={() => preencherDemo('gestor', 'admin', 4)}
              >
                AA Gestor (Dra. Beatriz)
              </button>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={carregando}>
              {carregando ? 'Entrando...' : 'Entrar no Sistema'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
