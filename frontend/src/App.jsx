import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import LoginModal from './components/LoginModal.jsx';
import TotemView from './pages/TotemView.jsx';
import PainelView from './pages/PainelView.jsx';
import AtendenteView from './pages/AtendenteView.jsx';
import GestorView from './pages/GestorView.jsx';
import SimuladorView from './pages/SimuladorView.jsx';
import { api } from './services/api.js';
import './App.css';

export default function App() {
  const [visaoAtual, setVisaoAtual] = useState('totem'); // 'totem', 'painel', 'atendente', 'gestor', 'simulador'
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [isLoginModalAberto, setIsLoginModalAberto] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [statusExpediente, setStatusExpediente] = useState(null);

  // Monitora status de conectividade / resiliência com a API
  useEffect(() => {
    const unsub = api.onStatusChange((online) => {
      setIsOnline(online);
    });
    return () => unsub();
  }, []);

  // Busca e sincroniza status do expediente a cada 4 segundos
  const carregarStatusSistema = async () => {
    try {
      const res = await api.obterStatusSistema();
      if (res?.expediente) {
        setStatusExpediente(res.expediente);
      }
    } catch (_err) {
      // Ignora erro passageiro de polling
    }
  };

  useEffect(() => {
    carregarStatusSistema();
    const interval = setInterval(carregarStatusSistema, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app-wrapper">
      {/* Barra de Navegação Superior */}
      <Navbar
        visaoAtual={visaoAtual}
        setVisaoAtual={setVisaoAtual}
        usuarioLogado={usuarioLogado}
        setUsuarioLogado={setUsuarioLogado}
        isOnline={isOnline}
        statusExpediente={statusExpediente}
        onAbrirLogin={() => setIsLoginModalAberto(true)}
      />

      {/* Banner de Resiliência / Reconexão e Avisos */}
      <StatusBanner isOnline={isOnline} />

      {/* Conteúdo Principal com Renderização Condicional das Visões */}
      <main className="main-content">
        {visaoAtual === 'totem' && (
          <TotemView statusExpediente={statusExpediente} />
        )}

        {visaoAtual === 'painel' && (
          <PainelView />
        )}

        {visaoAtual === 'atendente' && (
          <AtendenteView
            usuarioLogado={usuarioLogado}
            onAbrirLogin={() => setIsLoginModalAberto(true)}
          />
        )}

        {visaoAtual === 'gestor' && (
          <GestorView
            usuarioLogado={usuarioLogado}
            onAbrirLogin={() => setIsLoginModalAberto(true)}
          />
        )}

        {visaoAtual === 'simulador' && (
          <SimuladorView
            statusExpediente={statusExpediente}
            onAtualizarExpediente={carregarStatusSistema}
          />
        )}
      </main>

      {/* Modal de Autenticação */}
      <LoginModal
        isOpen={isLoginModalAberto}
        onClose={() => setIsLoginModalAberto(false)}
        onLoginSucesso={(user) => {
          setUsuarioLogado(user);
          if (user.isGestor) {
            setVisaoAtual('gestor');
          } else {
            setVisaoAtual('atendente');
          }
        }}
      />
    </div>
  );
}
