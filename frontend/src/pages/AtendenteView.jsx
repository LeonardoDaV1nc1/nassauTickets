import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { TIPOS_SENHA, STATUS_SENHA } from '../constants/rules.js';

export default function AtendenteView({ usuarioLogado, onAbrirLogin }) {
  const [guiche, setGuiche] = useState(usuarioLogado?.guiche || 1);
  const [statusGuiche, setStatusGuiche] = useState(null);
  const [carregandoAcao, setCarregandoAcao] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState(null);
  const [erro, setErro] = useState(null);

  const carregarStatus = async () => {
    try {
      const res = await api.obterStatusGuiche(guiche, usuarioLogado?.id);
      if (res?.dados) {
        setStatusGuiche(res.dados);
      }
    } catch (_err) {
      // Ignora erro passageiro de polling
    }
  };

  useEffect(() => {
    carregarStatus();
    const interval = setInterval(carregarStatus, 3000);
    return () => clearInterval(interval);
  }, [guiche, usuarioLogado]);

  const executarAcao = async (acaoFn, msgSucesso) => {
    setCarregandoAcao(true);
    setErro(null);
    setMensagemSucesso(null);
    try {
      await acaoFn();
      setMensagemSucesso(msgSucesso);
      await carregarStatus();
    } catch (err) {
      setErro(err.message || 'Erro ao executar ação.');
    } finally {
      setCarregandoAcao(false);
    }
  };

  // 1. Chamar Próxima Senha (aplica algoritmo de prioridade [SP] -> [SE | SG] -> [SP] -> [SE | SG])
  const handleChamarProxima = () => {
    executarAcao(
      () => api.chamarProxima(guiche, usuarioLogado?.id, usuarioLogado?.nome),
      'Próxima senha chamada com sucesso! Áudio disparado no Painel.'
    );
  };

  // 2. Chamar Novamente (2ª chamada - Última chamada)
  const handleChamarNovamente = () => {
    if (!statusGuiche?.senhaAtual) return;
    executarAcao(
      () => api.chamarNovamente(statusGuiche.senhaAtual.id, guiche, usuarioLogado?.id, usuarioLogado?.nome),
      'Senha rechamada! Anúncio "Última chamada" emitido no Painel.'
    );
  };

  // 3. Iniciar Atendimento
  const handleIniciarAtendimento = () => {
    if (!statusGuiche?.senhaAtual) return;
    executarAcao(
      () => api.iniciarAtendimento(statusGuiche.senhaAtual.id, usuarioLogado?.id),
      'Atendimento iniciado. Cronômetro de tempo de atendimento ativo.'
    );
  };

  // 4. Encerrar Atendimento
  const handleEncerrarAtendimento = () => {
    if (!statusGuiche?.senhaAtual) return;
    executarAcao(
      () => api.encerrarAtendimento(statusGuiche.senhaAtual.id, usuarioLogado?.id),
      'Atendimento concluído com sucesso e registrado na auditoria.'
    );
  };

  // 5. Registrar Não Comparecimento (após 2 chamadas)
  const handleNaoCompareceu = () => {
    if (!statusGuiche?.senhaAtual) return;
    executarAcao(
      () => api.registrarNaoComparecimento(statusGuiche.senhaAtual.id, usuarioLogado?.id),
      'Senha arquivada como NÃO COMPARECEU após as chamadas previstas.'
    );
  };

  const senhaAtual = statusGuiche?.senhaAtual;
  const resumo = statusGuiche?.resumoFila || { totalAguardando: 0, aguardandoSP: 0, aguardandoSE: 0, aguardandoSG: 0 };

  return (
    <div className="atendente-container">
      {/* Aviso de Login Recomendado */}
      {!usuarioLogado && (
        <div className="alert-box info mb-4">
          <span className="alert-icon">💡</span>
          <div className="flex-1">
            <strong>Modo Demonstração:</strong> Você está operando como atendente anônimo. Para registrar seu nome nos relatórios de auditoria,{' '}
            <button className="link-button" onClick={onAbrirLogin}>faça login aqui</button>.
          </div>
        </div>
      )}

      {/* Barra de Seleção de Guichê */}
      <div className="guiche-selector-bar">
        <div className="guiche-info">
          <span className="guiche-badge-aa">Agente Atendente (AA)</span>
          <h2 className="title-guiche">Terminal de Atendimento</h2>
        </div>

        <div className="guiche-control">
          <label htmlFor="select-guiche"><strong>Guichê Atual:</strong></label>
          <select
            id="select-guiche"
            className="select-guiche-input"
            value={guiche}
            onChange={(e) => setGuiche(Number(e.target.value))}
            disabled={carregandoAcao}
          >
            <option value={1}>Guichê 01 - Coleta e Triagem</option>
            <option value={2}>Guichê 02 - Coleta e Triagem</option>
            <option value={3}>Guichê 03 - Retirada e Cadastro</option>
            <option value={4}>Guichê 04 - Atendimento Geral</option>
          </select>
        </div>
      </div>

      {/* Alertas de Sucesso e Erro */}
      {mensagemSucesso && (
        <div className="alert-box success mb-4" role="alert">
          <span className="alert-icon">✓</span>
          <span>{mensagemSucesso}</span>
        </div>
      )}
      {erro && (
        <div className="alert-box error mb-4" role="alert">
          <span className="alert-icon">⚠️</span>
          <span>{erro}</span>
        </div>
      )}

      {/* Grid Principal do Atendente */}
      <div className="atendente-grid">
        {/* Painel de Controle da Senha Atual */}
        <div className="card-atendimento-atual">
          <div className="card-header-atend">
            <h3>STATUS DO GUICHÊ {guiche}</h3>
            {senhaAtual && (
              <span
                className="badge-status-atual"
                style={{
                  backgroundColor: STATUS_SENHA[senhaAtual.status]?.fundo || '#F3F4F6',
                  color: STATUS_SENHA[senhaAtual.status]?.cor || '#111827',
                }}
              >
                {STATUS_SENHA[senhaAtual.status]?.rotulo || senhaAtual.status}
              </span>
            )}
          </div>

          {senhaAtual ? (
            <div className="detalhes-senha-chamada">
              <div className="senha-chamada-main">
                <span className="tipo-tag" style={{ color: TIPOS_SENHA[senhaAtual.tipo]?.cor }}>
                  {TIPOS_SENHA[senhaAtual.tipo]?.nome}
                </span>
                <div className="numero-senha-atend">{senhaAtual.numero}</div>
                <div className="chamadas-count">
                  Chamadas realizadas: <strong>{senhaAtual.qtdChamadas} de 2</strong>
                  {senhaAtual.qtdChamadas >= 2 && <span className="text-danger ml-2 font-bold">(Limite atingido)</span>}
                </div>
              </div>

              {/* Botões de Ação de Acordo com a Máquina de Estados */}
              <div className="botoes-acoes-atend">
                {/* 1. Chamar Novamente (2ª Chamada) */}
                {(senhaAtual.status === 'CHAMADA' || senhaAtual.status === 'CHAMADA_NOVAMENTE') && (
                  <button
                    className="btn-acao btn-rechamada"
                    disabled={carregandoAcao || senhaAtual.qtdChamadas >= 2}
                    onClick={handleChamarNovamente}
                    title={senhaAtual.qtdChamadas >= 2 ? 'Limite de 2 chamadas já atingido' : 'Chamar novamente a senha com aviso de última chamada'}
                  >
                    📢 Chamar Novamente (Última Chamada)
                  </button>
                )}

                {/* 2. Iniciar Atendimento */}
                {(senhaAtual.status === 'CHAMADA' || senhaAtual.status === 'CHAMADA_NOVAMENTE') && (
                  <button
                    className="btn-acao btn-iniciar"
                    disabled={carregandoAcao}
                    onClick={handleIniciarAtendimento}
                  >
                    ▶️ Iniciar Atendimento
                  </button>
                )}

                {/* 3. Finalizar Atendimento */}
                {senhaAtual.status === 'EM_ATENDIMENTO' && (
                  <button
                    className="btn-acao btn-encerrar"
                    disabled={carregandoAcao}
                    onClick={handleEncerrarAtendimento}
                  >
                    ✅ Finalizar / Encerrar Atendimento
                  </button>
                )}

                {/* 4. Marcar Não Compareceu (após chamadas) */}
                {(senhaAtual.status === 'CHAMADA' || senhaAtual.status === 'CHAMADA_NOVAMENTE') && (
                  <button
                    className="btn-acao btn-nao-compareceu"
                    disabled={carregandoAcao}
                    onClick={handleNaoCompareceu}
                  >
                    🚫 Não Compareceu (Abandonada)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="guiche-livre-box">
              <span className="livre-icon">🟢</span>
              <h4>Guichê Livre para Atendimento</h4>
              <p>Clique abaixo para chamar a próxima senha respeitando a sequência de priorização do laboratório.</p>

              <button
                className="btn-chamar-proxima"
                disabled={carregandoAcao || resumo.totalAguardando === 0}
                onClick={handleChamarProxima}
              >
                {carregandoAcao ? 'Chamando...' : '🔔 Chamar Próxima Senha da Fila'}
              </button>
            </div>
          )}
        </div>

        {/* Resumo das Filas de Espera (Sem Expor Números das Próximas Senhas) */}
        <div className="card-resumo-filas">
          <div className="card-header-atend">
            <h3>DISPONIBILIDADE NA FILA</h3>
            <span className="badge-regra">Hierarquia $[SP \rightarrow SE \mid SG]$</span>
          </div>

          <div className="filas-stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Aguardando</span>
              <span className="stat-val">{resumo.totalAguardando}</span>
            </div>
            <div className="stat-card stat-sp">
              <span className="stat-label">Prioritárias (SP)</span>
              <span className="stat-val">{resumo.aguardandoSP}</span>
            </div>
            <div className="stat-card stat-se">
              <span className="stat-label">Exames (SE)</span>
              <span className="stat-val">{resumo.aguardandoSE}</span>
            </div>
            <div className="stat-card stat-sg">
              <span className="stat-label">Geral (SG)</span>
              <span className="stat-val">{resumo.aguardandoSG}</span>
            </div>
          </div>

          <div className="info-hierarquia-box">
            <strong>Regra de Negócio de Priorização:</strong>
            <p>
              O sistema busca automaticamente seguir a alternância: <code>[SP] → [SE | SG] → [SP] → [SE | SG]</code>. Se alguma fila estiver vazia, o algoritmo avança instantaneamente na sequência sem reter o guichê.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
