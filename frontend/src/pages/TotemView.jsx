import React, { useState } from 'react';
import { api } from '../services/api.js';
import { TIPOS_SENHA } from '../constants/rules.js';

export default function TotemView({ statusExpediente }) {
  const [senhaEmitida, setSenhaEmitida] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const handleEmitirSenha = async (tipo) => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await api.emitirSenha(tipo);
      setSenhaEmitida(res.dados);
    } catch (err) {
      setErro(err.message || 'Falha ao emitir senha. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  };

  const handleImprimirNova = () => {
    setSenhaEmitida(null);
    setErro(null);
  };

  const expedienteAberto = statusExpediente?.expedienteAberto ?? true;

  return (
    <div className="totem-container">
      <div className="totem-card">
        {/* Cabeçalho do Totem */}
        <div className="totem-header">
          <span className="totem-badge-ac">Agente Cliente (AC) • Autoatendimento</span>
          <h2 className="totem-title">Emissão de Senhas de Atendimento</h2>
          <p className="totem-subtitle">
            Selecione o tipo de atendimento desejado para retirar seu comprovante e aguardar no painel.
          </p>
        </div>

        {/* Mensagem de Erro */}
        {erro && (
          <div className="alert-box error" role="alert">
            <span className="alert-icon">⚠️</span>
            <span>{erro}</span>
          </div>
        )}

        {/* Aviso de Expediente Fechado */}
        {!expedienteAberto && (
          <div className="alert-box warning" role="alert">
            <span className="alert-icon">🕒</span>
            <div>
              <strong>Expediente Encerrado (07:00 às 17:00)</strong>
              <p>A emissão de novas senhas encontra-se suspensa até a reabertura do laboratório.</p>
            </div>
          </div>
        )}

        {/* Seção de Comprovante Emitido */}
        {senhaEmitida ? (
          <div className="ticket-result-container">
            <div className="ticket-receipt">
              <div className="ticket-header">
                <h3>LABORATÓRIO DE ANÁLISES CLÍNICAS</h3>
                <p>Comprovante de Senha • nassauTickets</p>
              </div>

              <div className="ticket-body">
                <span className="ticket-type-label">{senhaEmitida.tipoNome}</span>
                <div className="ticket-number">{senhaEmitida.numero}</div>
                <div className="ticket-status-tag">Status: AGUARDANDO CHAMADA</div>
              </div>

              <div className="ticket-footer">
                <div className="ticket-info-row">
                  <span>Data/Hora Emissão:</span>
                  <strong>{new Date(senhaEmitida.dataHoraEmissao).toLocaleString('pt-BR')}</strong>
                </div>
                <div className="ticket-info-row">
                  <span>Previsão de Tempo Médio:</span>
                  <strong>{TIPOS_SENHA[senhaEmitida.tipo]?.tmEsperado || 'Sob demanda'}</strong>
                </div>
                <p className="ticket-instructions">
                  Por favor, sente-se e acompanhe o <strong>Painel de Chamadas TV</strong>.
                </p>
              </div>
            </div>

            <button className="btn-primary mt-4" onClick={handleImprimirNova}>
              Emitir Nova Senha
            </button>
          </div>
        ) : (
          /* Botões de Seleção dos 3 Tipos de Senha */
          <div className="totem-buttons-grid">
            {/* 1. Senha Prioritária (SP) */}
            <button
              className="totem-btn btn-sp"
              disabled={carregando || !expedienteAberto}
              onClick={() => handleEmitirSenha('SP')}
            >
              <div className="totem-btn-top">
                <span className="btn-icon">♿</span>
                <span className="btn-code">SP</span>
              </div>
              <h3 className="btn-name">Atendimento Prioritário</h3>
              <p className="btn-desc">{TIPOS_SENHA.SP.descricao}</p>
              <div className="btn-footer">
                <span>Tempo de Referência: ~15 min</span>
              </div>
            </button>

            {/* 2. Retirada de Exames (SE) */}
            <button
              className="totem-btn btn-se"
              disabled={carregando || !expedienteAberto}
              onClick={() => handleEmitirSenha('SE')}
            >
              <div className="totem-btn-top">
                <span className="btn-icon">📄</span>
                <span className="btn-code">SE</span>
              </div>
              <h3 className="btn-name">Retirada de Exames</h3>
              <p className="btn-desc">{TIPOS_SENHA.SE.descricao}</p>
              <div className="btn-footer">
                <span>Prioridade Operacional Especial: &lt; 2 min</span>
              </div>
            </button>

            {/* 3. Senha Geral (SG) */}
            <button
              className="totem-btn btn-sg"
              disabled={carregando || !expedienteAberto}
              onClick={() => handleEmitirSenha('SG')}
            >
              <div className="totem-btn-top">
                <span className="btn-icon">🩺</span>
                <span className="btn-code">SG</span>
              </div>
              <h3 className="btn-name">Atendimento Geral</h3>
              <p className="btn-desc">{TIPOS_SENHA.SG.descricao}</p>
              <div className="btn-footer">
                <span>Tempo de Referência: ~5 min</span>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
