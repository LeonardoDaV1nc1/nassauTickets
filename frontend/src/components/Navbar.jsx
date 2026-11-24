import React from 'react';

export default function Navbar({
  visaoAtual,
  setVisaoAtual,
  usuarioLogado,
  setUsuarioLogado,
  isOnline,
  statusExpediente,
  onAbrirLogin,
}) {
  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* Logo e Título */}
        <div className="navbar-brand" onClick={() => setVisaoAtual('totem')}>
          <div className="brand-icon">🔬</div>
          <div>
            <h1 className="brand-title">nassauTickets</h1>
            <span className="brand-subtitle">Laboratório de Análises Clínicas</span>
          </div>
        </div>

        {/* Links de Navegação */}
        <nav className="navbar-links">
          <button
            className={`nav-btn ${visaoAtual === 'totem' ? 'active' : ''}`}
            onClick={() => setVisaoAtual('totem')}
          >
            📱 Totem (AC)
          </button>
          <button
            className={`nav-btn ${visaoAtual === 'painel' ? 'active' : ''}`}
            onClick={() => setVisaoAtual('painel')}
          >
            📺 Painel TV (AC)
          </button>
          <button
            className={`nav-btn ${visaoAtual === 'atendente' ? 'active' : ''}`}
            onClick={() => setVisaoAtual('atendente')}
          >
            👩‍⚕️ Guichê (AA)
          </button>
          <button
            className={`nav-btn ${visaoAtual === 'gestor' ? 'active' : ''}`}
            onClick={() => setVisaoAtual('gestor')}
          >
            📊 Gestor (AA)
          </button>
          <button
            className={`nav-btn ${visaoAtual === 'simulador' ? 'active' : ''}`}
            onClick={() => setVisaoAtual('simulador')}
          >
            ⚙️ Simulador
          </button>
        </nav>

        {/* Status do Sistema e Usuário */}
        <div className="navbar-actions">
          {/* Badge de Conectividade / Resiliência */}
          <div className={`status-pill ${isOnline ? 'online' : 'offline'}`}>
            <span className="status-dot"></span>
            <span>{isOnline ? 'API Conectada' : 'Offline (Reconectando)'}</span>
          </div>

          {/* Expediente */}
          {statusExpediente && (
            <div className={`expediente-pill ${statusExpediente.expedienteAberto ? 'aberto' : 'fechado'}`}>
              🕒 {statusExpediente.horaAtualFormatada || '07:00 - 17:00'}
              <span className="expediente-badge">
                {statusExpediente.expedienteAberto ? 'Expediente Aberto' : 'Expediente Encerrado'}
              </span>
            </div>
          )}

          {/* Login / Usuário */}
          {usuarioLogado ? (
            <div className="user-badge">
              <span className="user-name">👤 {usuarioLogado.nome}</span>
              <span className="user-role">{usuarioLogado.papel} (G{usuarioLogado.guiche})</span>
              <button
                className="btn-logout"
                title="Sair da sessão"
                onClick={() => setUsuarioLogado(null)}
              >
                Sair
              </button>
            </div>
          ) : (
            <button className="btn-login" onClick={onAbrirLogin}>
              🔑 Entrar (AA)
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
