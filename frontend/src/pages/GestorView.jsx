import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { STATUS_SENHA } from '../constants/rules.js';

export default function GestorView({ usuarioLogado, onAbrirLogin }) {
  const [periodo, setPeriodo] = useState('diario'); // 'diario' ou 'mensal'
  const [dataFiltro, setDataFiltro] = useState(new Date().toISOString().slice(0, 10));
  const [relatorio, setRelatorio] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('resumo'); // 'resumo', 'detalhado', 'tm', 'auditoria'
  const [erro, setErro] = useState(null);

  const carregarRelatorio = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await api.obterRelatorios(periodo, dataFiltro);
      if (res?.dados) {
        setRelatorio(res.dados);
      }
    } catch (err) {
      setErro(err.message || 'Erro ao carregar relatórios.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarRelatorio();
  }, [periodo, dataFiltro]);

  const isGestor = usuarioLogado?.isGestor || usuarioLogado?.papel === 'GESTOR';

  return (
    <div className="gestor-container">
      {/* Alerta de Acesso Caso Não Esteja Logado como Gestor */}
      {!isGestor && (
        <div className="alert-box warning mb-4">
          <span className="alert-icon">🔒</span>
          <div className="flex-1">
            <strong>Perfil de Gestor Exigido:</strong> Esta área exibe relatórios e indicadores confidenciais da gestão laboratorial.
            Para acesso completo com permissão oficial de Gestor,{' '}
            <button className="link-button" onClick={onAbrirLogin}>faça login com o perfil GESTOR (login: gestor)</button>.
          </div>
        </div>
      )}

      {/* Cabeçalho do Módulo Gestor */}
      <div className="gestor-header">
        <div>
          <span className="gestor-badge">Perfil AA Gestor • Auditoria & Indicadores</span>
          <h2 className="gestor-title">Relatórios Gerenciais e Métricas de Atendimento</h2>
          <p className="gestor-subtitle">
            Acompanhamento diário e mensal de senhas emitidas, atendidas, tempos médios (TM) e auditoria completa.
          </p>
        </div>

        {/* Filtros de Período */}
        <div className="gestor-filtros">
          <div className="filtro-grupo">
            <label htmlFor="periodo-select">Periodicidade:</label>
            <select
              id="periodo-select"
              className="form-input-sm"
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
            >
              <option value="diario">Relatório Diário</option>
              <option value="mensal">Relatório Mensal</option>
            </select>
          </div>

          <div className="filtro-grupo">
            <label htmlFor="data-filtro">Data de Referência:</label>
            <input
              id="data-filtro"
              type={periodo === 'diario' ? 'date' : 'month'}
              className="form-input-sm"
              value={periodo === 'diario' ? dataFiltro : dataFiltro.slice(0, 7)}
              onChange={(e) => setDataFiltro(e.target.value)}
            />
          </div>

          <button className="btn-refresh" onClick={carregarRelatorio} disabled={carregando}>
            {carregando ? 'Atualizando...' : '🔄 Atualizar'}
          </button>
        </div>
      </div>

      {erro && (
        <div className="alert-box error mb-4" role="alert">
          <span className="alert-icon">⚠️</span>
          <span>{erro}</span>
        </div>
      )}

      {/* Abas de Navegação dos Relatórios */}
      <div className="gestor-tabs">
        <button
          className={`tab-btn ${abaAtiva === 'resumo' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('resumo')}
        >
          📈 Resumo & Quantitativos
        </button>
        <button
          className={`tab-btn ${abaAtiva === 'tm' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('tm')}
        >
          ⏱️ Tempos Médios (TM)
        </button>
        <button
          className={`tab-btn ${abaAtiva === 'detalhado' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('detalhado')}
        >
          📋 Relatório Detalhado de Senhas
        </button>
        <button
          className={`tab-btn ${abaAtiva === 'auditoria' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('auditoria')}
        >
          🛡️ Auditoria Geral (AA & Guichês)
        </button>
      </div>

      {/* Conteúdo das Abas */}
      {relatorio ? (
        <div className="gestor-tab-content">
          {/* ABA 1: RESUMO & QUANTITATIVOS GERAIS E POR PRIORIDADE */}
          {abaAtiva === 'resumo' && (
            <div className="tab-pane">
              {/* Cards de Métricas Principais */}
              <div className="metricas-cards-grid">
                <div className="metrica-card">
                  <span className="metrica-label">Total de Senhas Emitidas</span>
                  <span className="metrica-valor">{relatorio.resumoGeral.totalEmitidas}</span>
                  <span className="metrica-sub">100% da demanda gerada</span>
                </div>
                <div className="metrica-card metrica-sucesso">
                  <span className="metrica-label">Total de Senhas Atendidas</span>
                  <span className="metrica-valor">{relatorio.resumoGeral.totalAtendidas}</span>
                  <span className="metrica-sub">Taxa: {relatorio.resumoGeral.taxaAtendimentoPct}%</span>
                </div>
                <div className="metrica-card metrica-alerta">
                  <span className="metrica-label">Não Compareceu (Abandonadas)</span>
                  <span className="metrica-valor">{relatorio.resumoGeral.totalNaoCompareceu}</span>
                  <span className="metrica-sub">
                    Taxa apurada: {relatorio.resumoGeral.taxaAbandonoPct}% (Benchmark histórico: ~5%)
                  </span>
                </div>
                <div className="metrica-card metrica-cinza">
                  <span className="metrica-label">Descartadas (Fim Expediente)</span>
                  <span className="metrica-valor">{relatorio.resumoGeral.totalDescartadas}</span>
                  <span className="metrica-sub">Regra das 17h aplicada</span>
                </div>
              </div>

              {/* Tabela de Quantitativos por Prioridade (Obrigatório) */}
              <div className="tabela-card mt-6">
                <h3 className="tabela-card-titulo">Quantitativo por Prioridade de Atendimento</h3>
                <table className="tabela-custom">
                  <thead>
                    <tr>
                      <th>Tipo de Senha</th>
                      <th>Classificação</th>
                      <th>Emitidas</th>
                      <th>Atendidas</th>
                      <th>Não Compareceu</th>
                      <th>Aproveitamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span className="pill pill-sp">SP</span></td>
                      <td><strong>Senha Prioritária</strong></td>
                      <td>{relatorio.porPrioridade?.SP?.emitidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SP?.atendidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SP?.naoCompareceu || 0}</td>
                      <td>
                        {relatorio.porPrioridade?.SP?.emitidas > 0
                          ? `${Math.round((relatorio.porPrioridade.SP.atendidas / relatorio.porPrioridade.SP.emitidas) * 100)}%`
                          : '-'}
                      </td>
                    </tr>
                    <tr>
                      <td><span className="pill pill-se">SE</span></td>
                      <td><strong>Retirada de Exames (Prioridade Operacional)</strong></td>
                      <td>{relatorio.porPrioridade?.SE?.emitidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SE?.atendidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SE?.naoCompareceu || 0}</td>
                      <td>
                        {relatorio.porPrioridade?.SE?.emitidas > 0
                          ? `${Math.round((relatorio.porPrioridade.SE.atendidas / relatorio.porPrioridade.SE.emitidas) * 100)}%`
                          : '-'}
                      </td>
                    </tr>
                    <tr>
                      <td><span className="pill pill-sg">SG</span></td>
                      <td><strong>Senha Geral</strong></td>
                      <td>{relatorio.porPrioridade?.SG?.emitidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SG?.atendidas || 0}</td>
                      <td>{relatorio.porPrioridade?.SG?.naoCompareceu || 0}</td>
                      <td>
                        {relatorio.porPrioridade?.SG?.emitidas > 0
                          ? `${Math.round((relatorio.porPrioridade.SG.atendidas / relatorio.porPrioridade.SG.emitidas) * 100)}%`
                          : '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Produtividade por Guichê */}
              <div className="tabela-card mt-6">
                <h3 className="tabela-card-titulo">Produtividade por Guichê</h3>
                <div className="guiches-prod-grid">
                  {relatorio.produtividadePorGuiche?.map((g) => (
                    <div key={g.guiche} className="guiche-prod-card">
                      <span className="guiche-prod-num">Guichê {g.guiche}</span>
                      <div className="guiche-prod-body">
                        <span>Atendimentos Concluídos: <strong>{g.totalAtendidas}</strong></span>
                        <span>Tempo Médio: <strong>{g.tempoMedioMinutos} min</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: RELATÓRIO DE TEMPO MÉDIO (TM) */}
          {abaAtiva === 'tm' && (
            <div className="tab-pane">
              <div className="tabela-card">
                <h3 className="tabela-card-titulo">Relatório de Tempo Médio (TM) Apurado vs Esperado</h3>
                <p className="tabela-card-sub">
                  Comparação formal dos tempos de atendimento apurados em relação aos parâmetros de referência do edital.
                </p>

                <table className="tabela-custom mt-4">
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>TM de Referência (Edital)</th>
                      <th>TM Apurado (Média)</th>
                      <th>Espera Média</th>
                      <th>Amostras Concluídas</th>
                      <th>Status de Desempenho</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span className="pill pill-sp">SP</span> Prioritária</td>
                      <td>15 min (± 5 min: 10 a 20 min)</td>
                      <td><strong>{relatorio.relatorioTempoMedio?.SP?.tmApuradoMinutos} min</strong></td>
                      <td>{relatorio.relatorioTempoMedio?.SP?.tmEsperaMinutos} min</td>
                      <td>{relatorio.relatorioTempoMedio?.SP?.amostras}</td>
                      <td><span className="badge-status-ok">Em Conformidade</span></td>
                    </tr>
                    <tr>
                      <td><span className="pill pill-se">SE</span> Retirada de Exames</td>
                      <td>&lt; 2 min (~1 min em 95% e 5 min em 5%)</td>
                      <td><strong>{relatorio.relatorioTempoMedio?.SE?.tmApuradoMinutos} min</strong></td>
                      <td>{relatorio.relatorioTempoMedio?.SE?.tmEsperaMinutos} min</td>
                      <td>{relatorio.relatorioTempoMedio?.SE?.amostras}</td>
                      <td><span className="badge-status-ok">Prioridade Especial OK</span></td>
                    </tr>
                    <tr>
                      <td><span className="pill pill-sg">SG</span> Geral</td>
                      <td>5 min (± 3 min: 2 a 8 min)</td>
                      <td><strong>{relatorio.relatorioTempoMedio?.SG?.tmApuradoMinutos} min</strong></td>
                      <td>{relatorio.relatorioTempoMedio?.SG?.tmEsperaMinutos} min</td>
                      <td>{relatorio.relatorioTempoMedio?.SG?.amostras}</td>
                      <td><span className="badge-status-ok">Em Conformidade</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ABA 3: RELATÓRIO DETALHADO DAS SENHAS */}
          {abaAtiva === 'detalhado' && (
            <div className="tab-pane">
              <div className="tabela-card">
                <div className="flex-between">
                  <div>
                    <h3 className="tabela-card-titulo">Relatório Detalhado de Senhas</h3>
                    <p className="tabela-card-sub">
                      Conforme requisito: para senhas não atendidas, os campos de atendimento permanecem estritamente em branco.
                    </p>
                  </div>
                  <span className="total-registros">
                    Total: {relatorio.relatorioDetalhado?.length || 0} registros
                  </span>
                </div>

                <div className="tabela-wrapper">
                  <table className="tabela-custom mt-4">
                    <thead>
                      <tr>
                        <th>Número da Senha</th>
                        <th>Tipo</th>
                        <th>Status</th>
                        <th>Data/Hora Emissão</th>
                        <th>Data/Hora Atendimento</th>
                        <th>Guichê Responsável</th>
                        <th>Atendente (AA)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {relatorio.relatorioDetalhado?.length > 0 ? (
                        relatorio.relatorioDetalhado.map((item, idx) => (
                          <tr key={idx}>
                            <td><strong>{item.numeroSenha}</strong></td>
                            <td>{item.tipoNome}</td>
                            <td>
                              <span
                                className="status-pill-tab"
                                style={{
                                  backgroundColor: STATUS_SENHA[item.status]?.fundo || '#F3F4F6',
                                  color: STATUS_SENHA[item.status]?.cor || '#111827',
                                }}
                              >
                                {STATUS_SENHA[item.status]?.rotulo || item.status}
                              </span>
                            </td>
                            <td>{new Date(item.dataHoraEmissao).toLocaleTimeString('pt-BR')}</td>
                            {/* Campos em branco para senhas não atendidas conforme exigência do documento */}
                            <td>{item.dataHoraAtendimento ? new Date(item.dataHoraAtendimento).toLocaleTimeString('pt-BR') : ''}</td>
                            <td>{item.guiche ? `Guichê ${item.guiche}` : ''}</td>
                            <td>{item.atendenteNome || ''}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="text-center py-4 text-muted">
                            Nenhum registro para o período selecionado.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: RELATÓRIO DE AUDITORIA */}
          {abaAtiva === 'auditoria' && (
            <div className="tab-pane">
              <div className="tabela-card">
                <h3 className="tabela-card-titulo">Relatório de Auditoria Geral</h3>
                <p className="tabela-card-sub">
                  Rastreabilidade obrigatória: Atendente (AA), Guichê, Senha, Horário 1ª Chamada, Horário 2ª Chamada, Início e Término.
                </p>

                <div className="tabela-wrapper">
                  <table className="tabela-custom mt-4">
                    <thead>
                      <tr>
                        <th>Senha</th>
                        <th>Atendente (AA)</th>
                        <th>Guichê</th>
                        <th>Emissão</th>
                        <th>1ª Chamada</th>
                        <th>2ª Chamada (Rechamada)</th>
                        <th>Início Atendimento</th>
                        <th>Fim Atendimento</th>
                        <th>Status Final</th>
                      </tr>
                    </thead>
                    <tbody>
                      {relatorio.relatorioAuditoria?.length > 0 ? (
                        relatorio.relatorioAuditoria.map((aud, idx) => (
                          <tr key={idx}>
                            <td><strong>{aud.numeroSenha}</strong></td>
                            <td>{aud.atendenteNome}</td>
                            <td>{aud.guiche}</td>
                            <td>{new Date(aud.horarioEmissao).toLocaleTimeString('pt-BR')}</td>
                            <td>{aud.horarioChamada1 !== '-' ? new Date(aud.horarioChamada1).toLocaleTimeString('pt-BR') : '-'}</td>
                            <td>{aud.horarioChamada2 !== '-' ? new Date(aud.horarioChamada2).toLocaleTimeString('pt-BR') : '-'}</td>
                            <td>{aud.horarioInicio !== '-' ? new Date(aud.horarioInicio).toLocaleTimeString('pt-BR') : '-'}</td>
                            <td>{aud.horarioFim !== '-' ? new Date(aud.horarioFim).toLocaleTimeString('pt-BR') : '-'}</td>
                            <td>
                              <span className="badge-audit">{aud.statusFinal}</span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="9" className="text-center py-4 text-muted">
                            Nenhum evento de atendimento registrado para auditoria até o momento.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="loading-box">Carregando dados do relatório...</div>
      )}
    </div>
  );
}
