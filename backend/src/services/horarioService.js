import { db } from '../database/db.js';
import { EXPEDIENTE } from '../constants/rules.js';

class HorarioService {
  getAgora() {
    const data = db.getData();
    if (data.horarioSimulado) {
      return new Date(data.horarioSimulado);
    }
    return new Date();
  }

  isExpedienteAberto() {
    const agora = this.getAgora();
    const hora = agora.getHours();
    // Expediente das 07:00 às 17:00 (17:00 em ponto fecha para novas emissões)
    const minutos = agora.getMinutes();
    const totalMinutos = hora * 60 + minutos;
    const inicio = EXPEDIENTE.HORA_INICIO * 60; // 07:00 = 420
    const fim = EXPEDIENTE.HORA_FIM * 60;       // 17:00 = 1020

    return totalMinutos >= inicio && totalMinutos < fim;
  }

  setHorarioSimulado(isoStringOuNull) {
    const data = db.getData();
    data.horarioSimulado = isoStringOuNull ? new Date(isoStringOuNull).toISOString() : null;
    db.save();
    return {
      horarioSimulado: data.horarioSimulado,
      agora: this.getAgora().toISOString(),
      expedienteAberto: this.isExpedienteAberto(),
    };
  }

  getStatusExpediente() {
    const agora = this.getAgora();
    return {
      agora: agora.toISOString(),
      horaAtualFormatada: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      expedienteAberto: this.isExpedienteAberto(),
      horarioInicio: `${String(EXPEDIENTE.HORA_INICIO).padStart(2, '0')}:00`,
      horarioFim: `${String(EXPEDIENTE.HORA_FIM).padStart(2, '0')}:00`,
      simulado: Boolean(db.getData().horarioSimulado),
    };
  }
}

export const horarioService = new HorarioService();
