import { db } from '../database/db.js';
import { TIPOS_SENHA, STATUS_SENHA } from '../constants/rules.js';

class RelatorioService {
  // Filtra senhas por período (diário ou mensal)
  filtrarPorPeriodo(senhas, tipoPeriodo, dataReferencia) {
    let ano, mes, dia;
    if (typeof dataReferencia === 'string' && dataReferencia.includes('-')) {
      const parts = dataReferencia.split('T')[0].split('-');
      ano = parseInt(parts[0], 10);
      mes = parseInt(parts[1], 10);
      dia = parseInt(parts[2], 10);
    } else {
      const ref = dataReferencia ? new Date(dataReferencia) : new Date();
      ano = ref.getFullYear();
      mes = ref.getMonth() + 1;
      dia = ref.getDate();
    }

    return senhas.filter((s) => {
      const rawDate = s.dataHoraEmissao || s.horarioEmissao;
      if (!rawDate) return false;
      const d = new Date(rawDate);
      if (tipoPeriodo === 'diario') {
        return d.getFullYear() === ano && (d.getMonth() + 1) === mes && d.getDate() === dia;
      }
      if (tipoPeriodo === 'mensal') {
        return d.getFullYear() === ano && (d.getMonth() + 1) === mes;
      }
      return true;
    });
  }

  // Gera o relatório completo exigido na especificação
  gerarRelatorio(tipoPeriodo = 'diario', dataReferencia = null) {
    const data = db.getData();
    const senhasPeriodo = this.filtrarPorPeriodo(data.senhas, tipoPeriodo, dataReferencia);
    const auditoriaPeriodo = this.filtrarPorPeriodo(data.auditoria, tipoPeriodo, dataReferencia);

    // 1. Quantitativos Gerais
    const totalEmitidas = senhasPeriodo.length;
    const totalAtendidas = senhasPeriodo.filter((s) => s.status === STATUS_SENHA.ATENDIDA).length;
    const totalNaoCompareceu = senhasPeriodo.filter((s) => s.status === STATUS_SENHA.NAO_COMPARECEU).length;
    const totalDescartadas = senhasPeriodo.filter((s) => s.status === STATUS_SENHA.DESCARTADA).length;
    const totalAguardando = senhasPeriodo.filter((s) => s.status === STATUS_SENHA.AGUARDANDO).length;
    const totalEmAtendimento = senhasPeriodo.filter((s) => s.status === STATUS_SENHA.EM_ATENDIMENTO).length;

    // 2. Quantitativos por Prioridade (SP, SE, SG)
    const porPrioridade = {
      SP: {
        emitidas: senhasPeriodo.filter((s) => s.tipo === 'SP').length,
        atendidas: senhasPeriodo.filter((s) => s.tipo === 'SP' && s.status === STATUS_SENHA.ATENDIDA).length,
        naoCompareceu: senhasPeriodo.filter((s) => s.tipo === 'SP' && s.status === STATUS_SENHA.NAO_COMPARECEU).length,
      },
      SE: {
        emitidas: senhasPeriodo.filter((s) => s.tipo === 'SE').length,
        atendidas: senhasPeriodo.filter((s) => s.tipo === 'SE' && s.status === STATUS_SENHA.ATENDIDA).length,
        naoCompareceu: senhasPeriodo.filter((s) => s.tipo === 'SE' && s.status === STATUS_SENHA.NAO_COMPARECEU).length,
      },
      SG: {
        emitidas: senhasPeriodo.filter((s) => s.tipo === 'SG').length,
        atendidas: senhasPeriodo.filter((s) => s.tipo === 'SG' && s.status === STATUS_SENHA.ATENDIDA).length,
        naoCompareceu: senhasPeriodo.filter((s) => s.tipo === 'SG' && s.status === STATUS_SENHA.NAO_COMPARECEU).length,
      },
    };

    // 3. Relatório Detalhado das Senhas
    // "para senhas não atendidas, os campos referentes ao atendimento devem ficar em branco"
    const relatorioDetalhado = senhasPeriodo.map((s) => {
      const atendida = s.status === STATUS_SENHA.ATENDIDA;
      return {
        numeroSenha: s.numero,
        tipo: s.tipo,
        tipoNome: TIPOS_SENHA[s.tipo]?.nome || s.tipo,
        status: s.status,
        dataHoraEmissao: s.dataHoraEmissao,
        dataHoraAtendimento: atendida ? s.dataHoraInicioAtendimento : null, // Em branco se não atendida
        dataHoraFimAtendimento: atendida ? s.dataHoraFimAtendimento : null, // Em branco se não atendida
        guiche: atendida ? s.guiche : (s.guiche || null),                   // Exibe guichê apenas se houve chamada/atendimento
        atendenteNome: atendida ? s.atendenteNome : null,
      };
    });

    // 4. Relatório de Tempo Médio (TM) Apurado vs Esperado e Variações
    const atendidasSP = senhasPeriodo.filter((s) => s.tipo === 'SP' && s.status === STATUS_SENHA.ATENDIDA && s.tempoAtendimentoSegundos != null);
    const atendidasSE = senhasPeriodo.filter((s) => s.tipo === 'SE' && s.status === STATUS_SENHA.ATENDIDA && s.tempoAtendimentoSegundos != null);
    const atendidasSG = senhasPeriodo.filter((s) => s.tipo === 'SG' && s.status === STATUS_SENHA.ATENDIDA && s.tempoAtendimentoSegundos != null);

    const calcularMediaMinutos = (lista) => {
      if (!lista.length) return 0;
      const somaSegundos = lista.reduce((acc, curr) => acc + (curr.tempoAtendimentoSegundos || 0), 0);
      return Number((somaSegundos / lista.length / 60).toFixed(2));
    };

    const calcularMediaEsperaMinutos = (lista) => {
      const comEspera = lista.filter((s) => s.tempoEsperaSegundos != null);
      if (!comEspera.length) return 0;
      const soma = comEspera.reduce((acc, curr) => acc + curr.tempoEsperaSegundos, 0);
      return Number((soma / comEspera.length / 60).toFixed(2));
    };

    const relatorioTempoMedio = {
      SP: {
        tipo: 'SP (Prioritária)',
        tmEsperado: '15 min (± 5 min: 10 a 20 min)',
        tmApuradoMinutos: calcularMediaMinutos(atendidasSP),
        tmEsperaMinutos: calcularMediaEsperaMinutos(atendidasSP),
        amostras: atendidasSP.length,
      },
      SE: {
        tipo: 'SE (Retirada de Exames)',
        tmEsperado: '< 2 min (~1 min em 95% e 5 min em 5%)',
        tmApuradoMinutos: calcularMediaMinutos(atendidasSE),
        tmEsperaMinutos: calcularMediaEsperaMinutos(atendidasSE),
        amostras: atendidasSE.length,
      },
      SG: {
        tipo: 'SG (Geral)',
        tmEsperado: '5 min (± 3 min: 2 a 8 min)',
        tmApuradoMinutos: calcularMediaMinutos(atendidasSG),
        tmEsperaMinutos: calcularMediaEsperaMinutos(atendidasSG),
        amostras: atendidasSG.length,
      },
      geral: {
        tmAtendimentoMedioMinutos: calcularMediaMinutos(senhasPeriodo.filter((s) => s.status === STATUS_SENHA.ATENDIDA)),
        tmEsperaMedioMinutos: calcularMediaEsperaMinutos(senhasPeriodo.filter((s) => s.tempoEsperaSegundos != null)),
      },
    };

    // 5. Relatório de Auditoria
    // Atendente (AA), guichê, senha, horário da 1ª chamada, horário da 2ª chamada, horário de início e término
    const relatorioAuditoria = data.auditoria.map((a) => ({
      id: a.id,
      atendenteNome: a.atendenteNome || 'Sistema',
      guiche: a.guiche || '-',
      numeroSenha: a.numeroSenha,
      tipoSenha: a.tipoSenha,
      horarioEmissao: a.horarioEmissao,
      horarioChamada1: a.horarioChamada1 || '-',
      horarioChamada2: a.horarioChamada2 || '-',
      horarioInicio: a.horarioInicio || '-',
      horarioFim: a.horarioFim || '-',
      statusFinal: a.statusFinal,
      duracaoAtendimentoMinutos: a.tempoAtendimentoSegundos != null ? (a.tempoAtendimentoSegundos / 60).toFixed(1) : '-',
    }));

    // 6. Métricas de Desempenho e Comparativo Histórico
    const taxaAbandonoApurada = totalEmitidas > 0 ? Number(((totalNaoCompareceu / totalEmitidas) * 100).toFixed(1)) : 0;
    const taxaAtendimentoApurada = totalEmitidas > 0 ? Number(((totalAtendidas / totalEmitidas) * 100).toFixed(1)) : 0;

    // Produtividade por Guichê
    const produtividadePorGuiche = [1, 2, 3, 4].map((g) => {
      const atendidasGuiche = senhasPeriodo.filter((s) => s.guiche === g && s.status === STATUS_SENHA.ATENDIDA);
      return {
        guiche: g,
        totalAtendidas: atendidasGuiche.length,
        tempoMedioMinutos: calcularMediaMinutos(atendidasGuiche),
      };
    });

    return {
      periodo: tipoPeriodo,
      dataReferencia: dataReferencia || new Date().toISOString().slice(0, 10),
      geradoEm: new Date().toISOString(),
      resumoGeral: {
        totalEmitidas,
        totalAtendidas,
        totalNaoCompareceu,
        totalDescartadas,
        totalAguardando,
        totalEmAtendimento,
        taxaAtendimentoPct: taxaAtendimentoApurada,
        taxaAbandonoPct: taxaAbandonoApurada,
        taxaAbandonoBenchmarkHistoricoPct: 5.0, // Histórico de ~5% mencionado no edital
      },
      porPrioridade,
      relatorioTempoMedio,
      produtividadePorGuiche,
      relatorioDetalhado,
      relatorioAuditoria,
    };
  }
}

export const relatorioService = new RelatorioService();
