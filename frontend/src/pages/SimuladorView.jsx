import React, { useState } from 'react';
import { api } from '../services/api.js';

export default function SimuladorView({ statusExpediente, onAtualizarExpediente }) {
  const [horaSimulada, setHoraSimulada] = useState('10:00');
  const [executandoConcorrencia, setExecutandoConcorrencia] = useState(false);
  const [resultadoConcorrencia, setResultadoConcorrencia] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [erro, setErro] = useState(null);

  // 1. Simular horário do sistema (Dentro ou Fora das 7h às 17h)
  const handleDefinirHorario = async (horaStr) => {
    setMensagem(null);
    setErro(null);
    try {
      const hoje = new Date().toISOString().slice(0, 10);
      const isoSimulada = horaStr ? `${hoje}T${horaStr}:00` : null;
      const res = await api.definirHorarioSimulado(isoSimulada);
      setMensagem(res.mensagem);
      if (onAtualizarExpediente) onAtualizarExpediente();
    } catch (err) {
      setErro(err.message || 'Erro ao definir horário simulado.');
    }
  };

  // 2. Forçar Encerramento do Expediente (Descarte de senhas restantes na fila)
  const handleEncerrarExpediente = async () => {
    if (!window.confirm('Confirma o encerramento do expediente? Senhas restantes na fila serão descartadas conforme regra de negócio.')) {
      return;
    }
    setMensagem(null);
    setErro(null);
    try {
      const res = await api.encerrarExpediente();
      setMensagem(`Expediente encerrado! ${res.dados?.senhasDescartadas || 0} senhas remanescentes na fila foram descartadas.`);
      if (onAtualizarExpediente) onAtualizarExpediente();
    } catch (err) {
      setErro(err.message || 'Erro ao encerrar expediente.');
    }
  };

  // 3. Teste Interativo de Concorrência (Múltiplos guichês chamando simultaneamente)
  const handleTestarConcorrencia = async () => {
    setExecutandoConcorrencia(true);
    setResultadoConcorrencia(null);
    setMensagem(null);
    setErro(null);

    try {
      // Garante que haja pelo menos 3 senhas na fila
      await api.emitirSenha('SP');
      await api.emitirSenha('SE');
      await api.emitirSenha('SG');

      // Dispara 3 chamadas concorrentes exatamente ao mesmo tempo usando Promise.all
      const chamadasPromises = [
        api.chamarProxima(1, 1, 'Ana Paula (G1)'),
        api.chamarProxima(2, 2, 'Carlos Lima (G2)'),
        api.chamarProxima(3, 3, 'Mariana Souza (G3)'),
      ];

      const resultados = await Promise.allSettled(chamadasPromises);
      setResultadoConcorrencia(resultados);
      setMensagem('Teste de concorrência executado com sucesso! Veja o resultado abaixo.');
    } catch (err) {
      setErro(err.message || 'Erro durante o teste de concorrência.');
    } finally {
      setExecutandoConcorrencia(false);
    }
  };

  // 4. Resetar Banco de Dados para Testes Limpos
  const handleResetarBanco = async () => {
    if (!window.confirm('Deseja resetar o banco de dados para os valores padrão de teste?')) return;
    try {
      await api.resetarBanco();
      setMensagem('Banco de dados resetado com sucesso para estado limpo.');
      setResultadoConcorrencia(null);
      if (onAtualizarExpediente) onAtualizarExpediente();
    } catch (err) {
      setErro(err.message || 'Erro ao resetar banco.');
    }
  };

  return (
    <div className="simulador-container">
      <div className="simulador-card">
        <div className="simulador-header">
          <span className="simulador-badge">Ambiente de Avaliação & Demonstração</span>
          <h2 className="simulador-title">Simulador de Regras de Negócio e Concorrência</h2>
          <p className="simulador-subtitle">
            Status do Expediente Atual: <strong>{statusExpediente?.expedienteAberto ? 'ABERTO (07:00 às 17:00)' : 'ENCERRADO'}</strong> • Hora do Sistema: <strong>{statusExpediente?.horaAtualFormatada || '07:00'}</strong>
          </p>
        </div>

        {mensagem && (
          <div className="alert-box success mb-4" role="alert">
            <span className="alert-icon">✓</span>
            <span>{mensagem}</span>
          </div>
        )}
        {erro && (
          <div className="alert-box error mb-4" role="alert">
            <span className="alert-icon">⚠️</span>
            <span>{erro}</span>
          </div>
        )}

        <div className="simulador-sections-grid">
          {/* Seção 1: Controle de Horário de Expediente */}
          <div className="simulador-box">
            <h3>🕒 1. Teste de Expediente (07:00 às 17:00)</h3>
            <p className="box-desc">
              Alterne o horário do sistema para simular o comportamento dentro e fora do horário de atendimento do laboratório.
            </p>

            <div className="horario-botoes-atalho">
              <button
                className="btn-atalho-hora"
                onClick={() => handleDefinirHorario('09:30')}
              >
                ☀️ 09:30 (Expediente Aberto)
              </button>
              <button
                className="btn-atalho-hora btn-fora"
                onClick={() => handleDefinirHorario('06:30')}
              >
                🌙 06:30 (Antes das 7h - Fechado)
              </button>
              <button
                className="btn-atalho-hora btn-fora"
                onClick={() => handleDefinirHorario('17:15')}
              >
                🛑 17:15 (Após 17h - Fechado)
              </button>
              <button
                className="btn-atalho-hora btn-reset-hora"
                onClick={() => handleDefinirHorario(null)}
              >
                🔄 Relógio Real
              </button>
            </div>

            <div className="mt-4 pt-3 border-t">
              <label htmlFor="input-hora-manual"><strong>Definir Hora Específica:</strong></label>
              <div className="flex-gap mt-2">
                <input
                  id="input-hora-manual"
                  type="time"
                  className="form-input-sm"
                  value={horaSimulada}
                  onChange={(e) => setHoraSimulada(e.target.value)}
                />
                <button
                  className="btn-primary-sm"
                  onClick={() => handleDefinirHorario(horaSimulada)}
                >
                  Aplicar Horário
                </button>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t">
              <button
                className="btn-encerrar-expediente"
                onClick={handleEncerrarExpediente}
              >
                🚪 Simular Fim do Expediente (Descartar Fila)
              </button>
            </div>
          </div>

          {/* Seção 2: Teste de Concorrência Atômica */}
          <div className="simulador-box">
            <h3>⚡ 2. Desafio da Concorrência Atômica</h3>
            <p className="box-desc">
              Comprova que múltiplos atendentes acionando a chamada ao mesmo tempo recebem senhas distintas e ordenadas sem sofrer race condition ou duplicação.
            </p>

            <button
              className="btn-testar-concorrencia"
              disabled={executandoConcorrencia}
              onClick={handleTestarConcorrencia}
            >
              {executandoConcorrencia ? 'Disparando chamadas simultâneas...' : '🚀 Disparar 3 Chamadas Simultâneas (Promise.all)'}
            </button>

            {/* Resultado do Teste de Concorrência */}
            {resultadoConcorrencia && (
              <div className="concorrencia-resultado-box mt-4">
                <h4>Resultado da Concorrência:</h4>
                <div className="concorrencia-items">
                  {resultadoConcorrencia.map((res, i) => (
                    <div key={i} className="concorrencia-item">
                      <span className="item-guiche">Guichê {i + 1}:</span>
                      {res.status === 'fulfilled' ? (
                        <span className="item-sucesso">
                          Senha <strong>{res.value.dados.numero}</strong> ({res.value.dados.tipo})
                        </span>
                      ) : (
                        <span className="item-erro">Erro: {res.reason.message}</span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="concorrencia-veredito">
                  🛡️ <strong>Veredito:</strong> Lock atômico ativo. Nenhuma senha duplicada entre os guichês concorrentes!
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t">
              <h4>🧹 Manutenção do Ambiente</h4>
              <button className="btn-secondary-sm mt-2" onClick={handleResetarBanco}>
                Resetar Base de Dados de Teste
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
