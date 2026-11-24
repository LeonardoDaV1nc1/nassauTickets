import React, { useState, useEffect } from 'react';
import { audioService } from '../services/audioService.js';

export default function StatusBanner({ isOnline }) {
  const [alertaChamada, setAlertaChamada] = useState(null);

  useEffect(() => {
    // Registra listener para notificações visuais de chamada
    audioService.registrarCallbackVisual((info) => {
      setAlertaChamada(info);
      const timer = setTimeout(() => {
        setAlertaChamada(null);
      }, 7000); // Exibe banner por 7 segundos
      return () => clearTimeout(timer);
    });
  }, []);

  return (
    <>
      {/* Alerta de Queda de Backend / Resiliência */}
      {!isOnline && (
        <div className="banner-offline" role="alert">
          <div className="banner-content">
            <span className="banner-icon">⚠️</span>
            <div>
              <strong>Atenção: Conexão com o servidor interrompida!</strong>
              <p>O sistema está operando em modo de resiliência. As últimas informações conhecidas permanecem salvas e a reconexão automática está em andamento.</p>
            </div>
          </div>
        </div>
      )}

      {/* Alerta de Nova Chamada na Tela (Acessibilidade e Fallback de Áudio) */}
      {alertaChamada && (
        <div className={`banner-chamada ${alertaChamada.isUltimaChamada ? 'ultima-chamada' : ''}`} role="status">
          <div className="chamada-pulse">🔔</div>
          <div className="chamada-detalhe">
            <span className="chamada-titulo">
              {alertaChamada.isUltimaChamada ? '⚠️ ÚLTIMA CHAMADA DE ATENDIMENTO!' : '📢 ATENÇÃO: NOVA CHAMADA!'}
            </span>
            <span className="chamada-frase">{alertaChamada.texto}</span>
          </div>
          <button className="btn-fechar-alerta" onClick={() => setAlertaChamada(null)}>✕</button>
        </div>
      )}
    </>
  );
}
