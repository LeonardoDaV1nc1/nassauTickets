import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api.js';
import { audioService } from '../services/audioService.js';
import { TIPOS_SENHA, STATUS_SENHA } from '../constants/rules.js';

export default function PainelView() {
  const [painelDados, setPainelDados] = useState({
    ultimasChamadas: [],
    senhaAtual: null,
    totalAguardandoNaFilas: 0,
  });
  const [audioAtivo, setAudioAtivo] = useState(true);
  const [ultimaSenhaFaladaId, setUltimaSenhaFaladaId] = useState(null);
  const [ultimaHoraFalada, setUltimaHoraFalada] = useState(null);
  const intervalRef = useRef(null);

  // Busca dados do painel a cada 2.5 segundos
  const carregarPainel = async () => {
    try {
      const res = await api.obterPainel();
      if (res?.dados) {
        setPainelDados(res.dados);

        // Se houver nova chamada ou rechamada, dispara áudio
        const atual = res.dados.senhaAtual;
        if (atual) {
          const timestampChamada = atual.horarioChamada;
          const ehNovaChamada = atual.id !== ultimaSenhaFaladaId || timestampChamada !== ultimaHoraFalada;

          if (ehNovaChamada) {
            setUltimaSenhaFaladaId(atual.id);
            setUltimaHoraFalada(timestampChamada);

            const isUltimaChamada = atual.status === 'CHAMADA_NOVAMENTE' || atual.qtdChamadas > 1;
            audioService.anunciarChamada(atual, atual.guiche, isUltimaChamada);
          }
        }
      }
    } catch (_err) {
      // Falha silenciosa capturada pelo api.onStatusChange no Navbar/StatusBanner
    }
  };

  useEffect(() => {
    carregarPainel();
    intervalRef.current = setInterval(carregarPainel, 2500);
    return () => clearInterval(intervalRef.current);
  }, [ultimaSenhaFaladaId, ultimaHoraFalada]);

  const toggleAudio = () => {
    const novoStatus = !audioAtivo;
    setAudioAtivo(novoStatus);
    audioService.setAudioHabilitado(novoStatus);
  };

  const senhaAtual = painelDados.senhaAtual;
  const historico = painelDados.ultimasChamadas.slice(1); // Demais 4 senhas anteriores

  return (
    <div className="painel-tv-container">
      {/* Barra Superior do Painel TV */}
      <div className="painel-header">
        <div className="painel-brand">
          <span className="painel-logo-icon">📺</span>
          <div>
            <h1 className="painel-main-title">PAINEL DE CHAMADAS</h1>
            <span className="painel-sub-title">Laboratório de Análises Clínicas • Recepção Principal</span>
          </div>
        </div>

        <div className="painel-header-right">
          <button
            className={`btn-audio-toggle ${audioAtivo ? 'audio-on' : 'audio-off'}`}
            onClick={toggleAudio}
            title={audioAtivo ? 'Desativar sintetizador de voz' : 'Ativar sintetizador de voz'}
          >
            {audioAtivo ? '🔊 Voz Ativa (pt-BR)' : '🔇 Voz Desativada'}
          </button>
          <div className="relogio-digital">
            {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>

      {/* Grid Principal do Painel */}
      <div className="painel-grid">
        {/* Lado Esquerdo: SENHA ATUAL COM DESTAQUE MÁXIMO */}
        <div className="painel-card-principal">
          <div className="card-top-label">
            <span className="pulse-indicator"></span>
            CHAMADA ATUAL
          </div>

          {senhaAtual ? (
            <div className="chamada-atual-content">
              {/* Badge de Tipo */}
              <div
                className="badge-tipo-gigante"
                style={{
                  backgroundColor: TIPOS_SENHA[senhaAtual.tipo]?.corFundo || '#E0E7FF',
                  color: TIPOS_SENHA[senhaAtual.tipo]?.cor || '#3730A3',
                }}
              >
                {TIPOS_SENHA[senhaAtual.tipo]?.nome || senhaAtual.tipo}
              </div>

              {/* Número da Senha Gigante */}
              <div className="numero-senha-gigante">
                {senhaAtual.numero}
              </div>

              {/* Status e Indicador de Rechamada */}
              {senhaAtual.status === 'CHAMADA_NOVAMENTE' && (
                <div className="badge-rechamada-alerta">
                  ⚠️ ÚLTIMA CHAMADA (2ª VEZ)
                </div>
              )}

              {/* Direcionamento de Guichê */}
              <div className="guiche-destaque-box">
                <span className="guiche-label">DIRIJA-SE AO</span>
                <span className="guiche-numero">GUICHÊ {senhaAtual.guiche}</span>
              </div>
            </div>
          ) : (
            <div className="painel-vazio">
              <span className="vazio-icon">⏳</span>
              <h3>Aguardando próxima chamada...</h3>
              <p>O painel será atualizado automaticamente quando um guichê acionar o atendimento.</p>
            </div>
          )}
        </div>

        {/* Lado Direito: AS 4 SENHAS CHAMADAS ANTERIORES */}
        <div className="painel-card-historico">
          <div className="card-top-label">
            ÚLTIMAS SENHAS CHAMADAS (HISTÓRICO)
          </div>

          <div className="historico-lista">
            {historico.length > 0 ? (
              historico.map((s, idx) => (
                <div key={s.id || idx} className="historico-item">
                  <div className="historico-item-left">
                    <span
                      className="historico-tipo-pill"
                      style={{
                        backgroundColor: TIPOS_SENHA[s.tipo]?.corFundo || '#F3F4F6',
                        color: TIPOS_SENHA[s.tipo]?.cor || '#111827',
                      }}
                    >
                      {s.tipo}
                    </span>
                    <span className="historico-numero">{s.numero}</span>
                  </div>

                  <div className="historico-item-right">
                    <span className="historico-guiche">Guichê {s.guiche}</span>
                    <span
                      className="historico-status-badge"
                      style={{
                        color: STATUS_SENHA[s.status]?.cor || '#4B5563',
                        backgroundColor: STATUS_SENHA[s.status]?.fundo || '#F3F4F6',
                      }}
                    >
                      {STATUS_SENHA[s.status]?.rotulo || s.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="historico-vazio">
                Nenhum histórico anterior registrado hoje.
              </div>
            )}
          </div>

          {/* Rodapé informativo de conformidade com os requisitos */}
          <div className="painel-footer-compliance">
            <span>🛡️ <strong>Regra de Sigilo:</strong> A próxima senha na fila é protegida e não é exibida antes da chamada oficial.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
