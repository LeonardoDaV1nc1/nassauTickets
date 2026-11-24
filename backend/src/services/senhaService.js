import { db } from '../database/db.js';
import { STATUS_SENHA, TIPOS_SENHA, TRANSIÇÕES_VALIDAS } from '../constants/rules.js';
import { horarioService } from './horarioService.js';

class SenhaService {
  // Formata data atual como YYMMDD
  getDataStringYYMMDD(date) {
    const d = date || horarioService.getAgora();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return { str: `${yy}${mm}${dd}`, dateKey: `${d.getFullYear()}-${mm}-${dd}` };
  }

  // 1. Emissão de Senhas pelo AC (Totem)
  async emitirSenha(tipoEntrada) {
    const tipo = (tipoEntrada || '').toUpperCase();
    if (!TIPOS_SENHA[tipo]) {
      throw new Error(`Tipo de senha inválido: ${tipo}. Tipos válidos são: SP, SE, SG.`);
    }

    if (!horarioService.isExpedienteAberto()) {
      throw new Error('Expediente encerrado. A emissão de novas senhas ocorre exclusivamente das 07:00 às 17:00.');
    }

    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      const { str: yymmdd, dateKey } = this.getDataStringYYMMDD(agora);

      // Sequencial SQ de 3 dígitos reiniciado DIARIAMENTE para o tipo
      const senhasDoDia = data.senhas.filter(
        (s) => s.dataReferencia === dateKey && s.tipo === tipo
      );
      const sequencial = senhasDoDia.length + 1;
      const sequencialFormatado = String(sequencial).padStart(3, '0');
      const numeroSenha = `${yymmdd}-${tipo}${sequencialFormatado}`;

      const novaSenha = {
        id: data.senhas.length + 1,
        numero: numeroSenha,
        dataReferencia: dateKey,
        tipo,
        tipoNome: TIPOS_SENHA[tipo].nome,
        sequencial,
        status: STATUS_SENHA.AGUARDANDO, // Transiciona de EMITIDA para AGUARDANDO
        qtdChamadas: 0,
        dataHoraEmissao: agora.toISOString(),
        dataHoraChamada1: null,
        dataHoraChamada2: null,
        dataHoraInicioAtendimento: null,
        dataHoraFimAtendimento: null,
        guiche: null,
        atendenteId: null,
        atendenteNome: null,
        tempoEsperaSegundos: null,
        tempoAtendimentoSegundos: null,
      };

      data.senhas.push(novaSenha);
      return novaSenha;
    });
  }

  // 2. Algoritmo de Priorização: [SP] -> [SE | SG] -> [SP] -> [SE | SG]
  // Protegido por lock atômico contra concorrência entre atendentes
  async chamarProxima(guiche, atendenteId, atendenteNome) {
    if (!guiche) {
      throw new Error('O número do guichê é obrigatório para chamar uma senha.');
    }

    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();

      // Todas as senhas que estão na fila AGUARDANDO
      const fila = data.senhas.filter((s) => s.status === STATUS_SENHA.AGUARDANDO);
      if (fila.length === 0) {
        throw new Error('Não há senhas aguardando atendimento na fila.');
      }

      const filaSP = fila.filter((s) => s.tipo === 'SP');
      const filaSE = fila.filter((s) => s.tipo === 'SE');
      const filaSG = fila.filter((s) => s.tipo === 'SG');

      let senhaEscolhida = null;
      const prioridadeEsperada = data.proximaPrioridadeChamada || 'SP';

      if (prioridadeEsperada === 'SP') {
        if (filaSP.length > 0) {
          senhaEscolhida = filaSP[0];
          data.proximaPrioridadeChamada = 'GERAL_EXAME';
        } else if (filaSE.length > 0) {
          // Fallback inteligente: SE tem prioridade operacional especial sobre SG
          senhaEscolhida = filaSE[0];
          data.proximaPrioridadeChamada = 'SP';
        } else if (filaSG.length > 0) {
          senhaEscolhida = filaSG[0];
          data.proximaPrioridadeChamada = 'SP';
        }
      } else {
        // prioridadeEsperada === 'GERAL_EXAME'
        if (filaSE.length > 0) {
          senhaEscolhida = filaSE[0];
          data.proximaPrioridadeChamada = 'SP';
        } else if (filaSG.length > 0) {
          senhaEscolhida = filaSG[0];
          data.proximaPrioridadeChamada = 'SP';
        } else if (filaSP.length > 0) {
          // Fallback inteligente se não houver SE nem SG
          senhaEscolhida = filaSP[0];
          data.proximaPrioridadeChamada = 'GERAL_EXAME';
        }
      }

      if (!senhaEscolhida) {
        throw new Error('Não foi possível selecionar uma senha da fila.');
      }

      // Aplica a primeira chamada
      senhaEscolhida.status = STATUS_SENHA.CHAMADA;
      senhaEscolhida.qtdChamadas = 1;
      senhaEscolhida.dataHoraChamada1 = agora.toISOString();
      senhaEscolhida.guiche = Number(guiche);
      senhaEscolhida.atendenteId = atendenteId || null;
      senhaEscolhida.atendenteNome = atendenteNome || `Atendente Guichê ${guiche}`;

      // Monta áudio text-to-speech padrão para o painel
      senhaEscolhida.audioAnuncio = `${TIPOS_SENHA[senhaEscolhida.tipo].nome}, senha ${senhaEscolhida.numero}, dirigir-se ao guichê ${guiche}`;

      return senhaEscolhida;
    });
  }

  // 3. "Chamar Novamente" (2ª chamada)
  async chamarNovamente(senhaId, guiche, atendenteId, atendenteNome) {
    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      const senha = data.senhas.find((s) => s.id === Number(senhaId));

      if (!senha) {
        throw new Error('Senha não encontrada.');
      }

      if (senha.status !== STATUS_SENHA.CHAMADA && senha.status !== STATUS_SENHA.CHAMADA_NOVAMENTE) {
        throw new Error(`Não é possível rechamar uma senha no status ${senha.status}.`);
      }

      senha.qtdChamadas = 2;
      senha.status = STATUS_SENHA.CHAMADA_NOVAMENTE;
      senha.dataHoraChamada2 = agora.toISOString();
      if (guiche) senha.guiche = Number(guiche);
      if (atendenteId) senha.atendenteId = atendenteId;
      if (atendenteNome) senha.atendenteNome = atendenteNome;

      // Áudio obrigatório: precedido de "Última chamada"
      senha.audioAnuncio = `Última chamada! ${TIPOS_SENHA[senha.tipo].nome}, senha ${senha.numero}, dirigir-se ao guichê ${senha.guiche}`;

      return senha;
    });
  }

  // 4. Iniciar Atendimento
  async iniciarAtendimento(senhaId, atendenteId) {
    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      const senha = data.senhas.find((s) => s.id === Number(senhaId));

      if (!senha) {
        throw new Error('Senha não encontrada.');
      }

      if (senha.status !== STATUS_SENHA.CHAMADA && senha.status !== STATUS_SENHA.CHAMADA_NOVAMENTE) {
        throw new Error(`Para iniciar atendimento, a senha deve estar CHAMADA. Status atual: ${senha.status}.`);
      }

      senha.status = STATUS_SENHA.EM_ATENDIMENTO;
      senha.dataHoraInicioAtendimento = agora.toISOString();
      if (atendenteId) senha.atendenteId = atendenteId;

      return senha;
    });
  }

  // 5. Encerrar Atendimento
  async encerrarAtendimento(senhaId, atendenteId) {
    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      const senha = data.senhas.find((s) => s.id === Number(senhaId));

      if (!senha) {
        throw new Error('Senha não encontrada.');
      }

      if (senha.status !== STATUS_SENHA.EM_ATENDIMENTO) {
        throw new Error(`Para encerrar atendimento, a senha deve estar EM_ATENDIMENTO. Status atual: ${senha.status}.`);
      }

      senha.status = STATUS_SENHA.ATENDIDA;
      senha.dataHoraFimAtendimento = agora.toISOString();

      // Cálculo de tempos em segundos
      const inicioEspera = new Date(senha.dataHoraEmissao).getTime();
      const fimEspera = new Date(senha.dataHoraChamada1).getTime();
      senha.tempoEsperaSegundos = Math.max(0, Math.round((fimEspera - inicioEspera) / 1000));

      const inicioAtend = new Date(senha.dataHoraInicioAtendimento).getTime();
      const fimAtend = agora.getTime();
      senha.tempoAtendimentoSegundos = Math.max(0, Math.round((fimAtend - inicioAtend) / 1000));

      // Gravação na auditoria
      data.auditoria.push({
        id: data.auditoria.length + 1,
        senhaId: senha.id,
        numeroSenha: senha.numero,
        tipoSenha: senha.tipo,
        atendenteId: senha.atendenteId,
        atendenteNome: senha.atendenteNome,
        guiche: senha.guiche,
        horarioEmissao: senha.dataHoraEmissao,
        horarioChamada1: senha.dataHoraChamada1,
        horarioChamada2: senha.dataHoraChamada2,
        horarioInicio: senha.dataHoraInicioAtendimento,
        horarioFim: senha.dataHoraFimAtendimento,
        statusFinal: STATUS_SENHA.ATENDIDA,
        tempoEsperaSegundos: senha.tempoEsperaSegundos,
        tempoAtendimentoSegundos: senha.tempoAtendimentoSegundos,
        registradoEm: agora.toISOString(),
      });

      return senha;
    });
  }

  // 6. Não Comparecimento (Abandono após 2 chamadas)
  async registrarNaoComparecimento(senhaId, atendenteId) {
    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      const senha = data.senhas.find((s) => s.id === Number(senhaId));

      if (!senha) {
        throw new Error('Senha não encontrada.');
      }

      if (senha.status !== STATUS_SENHA.CHAMADA && senha.status !== STATUS_SENHA.CHAMADA_NOVAMENTE) {
        throw new Error(`Não comparecimento só pode ser registrado para senhas chamadas. Status atual: ${senha.status}.`);
      }

      senha.status = STATUS_SENHA.NAO_COMPARECEU;
      senha.dataHoraFimAtendimento = agora.toISOString();

      // Gravação na auditoria
      data.auditoria.push({
        id: data.auditoria.length + 1,
        senhaId: senha.id,
        numeroSenha: senha.numero,
        tipoSenha: senha.tipo,
        atendenteId: senha.atendenteId,
        atendenteNome: senha.atendenteNome,
        guiche: senha.guiche,
        horarioEmissao: senha.dataHoraEmissao,
        horarioChamada1: senha.dataHoraChamada1,
        horarioChamada2: senha.dataHoraChamada2,
        horarioInicio: null, // Em branco conforme regra
        horarioFim: null,    // Em branco conforme regra
        statusFinal: STATUS_SENHA.NAO_COMPARECEU,
        tempoEsperaSegundos: null,
        tempoAtendimentoSegundos: null,
        registradoEm: agora.toISOString(),
      });

      return senha;
    });
  }

  // 7. Encerramento do Expediente: Atendimentos em andamento continuam, senhas na fila são descartadas
  async encerrarExpediente() {
    return await db.withLock(async (data) => {
      const agora = horarioService.getAgora();
      let descartadas = 0;

      data.senhas.forEach((s) => {
        if (s.status === STATUS_SENHA.AGUARDANDO) {
          s.status = STATUS_SENHA.DESCARTADA;
          s.dataHoraFimAtendimento = agora.toISOString();
          descartadas++;

          data.auditoria.push({
            id: data.auditoria.length + 1,
            senhaId: s.id,
            numeroSenha: s.numero,
            tipoSenha: s.tipo,
            atendenteId: null,
            atendenteNome: null,
            guiche: null,
            horarioEmissao: s.dataHoraEmissao,
            horarioChamada1: null,
            horarioChamada2: null,
            horarioInicio: null,
            horarioFim: null,
            statusFinal: STATUS_SENHA.DESCARTADA,
            tempoEsperaSegundos: null,
            tempoAtendimentoSegundos: null,
            registradoEm: agora.toISOString(),
          });
        }
      });

      return {
        mensagem: 'Expediente encerrado com sucesso. Senhas remanescentes na fila foram descartadas.',
        senhasDescartadas: descartadas,
        dataHora: agora.toISOString(),
      };
    });
  }

  // 8. Painel de Chamadas: Retorna ESTRITAMENTE as 5 últimas senhas chamadas
  // PROIBIDO exibir a próxima senha da fila antes de ser chamada!
  obterPainelChamadas() {
    const data = db.getData();
    // Considera senhas que já foram chamadas ao menos 1 vez
    const chamadas = data.senhas.filter((s) =>
      [
        STATUS_SENHA.CHAMADA,
        STATUS_SENHA.CHAMADA_NOVAMENTE,
        STATUS_SENHA.EM_ATENDIMENTO,
        STATUS_SENHA.ATENDIDA,
        STATUS_SENHA.NAO_COMPARECEU,
      ].includes(s.status) && s.dataHoraChamada1
    );

    // Ordena pela chamada mais recente primeiro
    chamadas.sort((a, b) => {
      const timeA = new Date(a.dataHoraChamada2 || a.dataHoraChamada1).getTime();
      const timeB = new Date(b.dataHoraChamada2 || b.dataHoraChamada1).getTime();
      return timeB - timeA;
    });

    const ultimas5 = chamadas.slice(0, 5).map((s) => ({
      id: s.id,
      numero: s.numero,
      tipo: s.tipo,
      tipoNome: s.tipoNome,
      guiche: s.guiche,
      status: s.status,
      qtdChamadas: s.qtdChamadas,
      horarioChamada: s.dataHoraChamada2 || s.dataHoraChamada1,
      audioAnuncio: s.audioAnuncio,
    }));

    return {
      ultimasChamadas: ultimas5,
      senhaAtual: ultimas5[0] || null,
      totalAguardandoNaFilas: data.senhas.filter((s) => s.status === STATUS_SENHA.AGUARDANDO).length,
    };
  }

  // Status do Guichê e Fila do Atendente
  obterStatusAtendente(guiche, atendenteId) {
    const data = db.getData();
    const g = Number(guiche);

    // Senha atualmente sob cuidado deste guichê
    const senhaAtual = data.senhas.find(
      (s) =>
        s.guiche === g &&
        [STATUS_SENHA.CHAMADA, STATUS_SENHA.CHAMADA_NOVAMENTE, STATUS_SENHA.EM_ATENDIMENTO].includes(s.status)
    );

    // Totais de fila (apenas contadores, sem expor números das senhas futuras)
    const aguardandoSP = data.senhas.filter((s) => s.status === STATUS_SENHA.AGUARDANDO && s.tipo === 'SP').length;
    const aguardandoSE = data.senhas.filter((s) => s.status === STATUS_SENHA.AGUARDANDO && s.tipo === 'SE').length;
    const aguardandoSG = data.senhas.filter((s) => s.status === STATUS_SENHA.AGUARDANDO && s.tipo === 'SG').length;

    return {
      guiche: g,
      senhaAtual: senhaAtual || null,
      proximaPrioridadeSistema: data.proximaPrioridadeChamada,
      resumoFila: {
        totalAguardando: aguardandoSP + aguardandoSE + aguardandoSG,
        aguardandoSP,
        aguardandoSE,
        aguardandoSG,
      },
    };
  }
}

export const senhaService = new SenhaService();
