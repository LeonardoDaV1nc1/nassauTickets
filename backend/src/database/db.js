import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATUS_SENHA, PERFIS } from '../constants/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'nassautickets_db.json');

// Garante existência da pasta de dados
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Carga inicial padrão
const INITIAL_DATA = {
  usuarios: [
    {
      id: 1,
      login: 'atendente1',
      senha: '123',
      nome: 'Ana Paula Silva',
      papel: PERFIS.ATENDENTE,
      guichePadrao: 1,
      ativo: true,
    },
    {
      id: 2,
      login: 'atendente2',
      senha: '123',
      nome: 'Carlos Eduardo Lima',
      papel: PERFIS.ATENDENTE,
      guichePadrao: 2,
      ativo: true,
    },
    {
      id: 3,
      login: 'atendente3',
      senha: '123',
      nome: 'Mariana Souza',
      papel: PERFIS.ATENDENTE,
      guichePadrao: 3,
      ativo: true,
    },
    {
      id: 4,
      login: 'gestor',
      senha: 'admin',
      nome: 'Dra. Beatriz Santos',
      papel: PERFIS.GESTOR,
      guichePadrao: 4,
      ativo: true,
    },
  ],
  guiches: [
    { numero: 1, nome: 'Guichê 01 - Coleta e Triagem', ativo: true },
    { numero: 2, nome: 'Guichê 02 - Coleta e Triagem', ativo: true },
    { numero: 3, nome: 'Guichê 03 - Retirada e Cadastro', ativo: true },
    { numero: 4, nome: 'Guichê 04 - Atendimento Geral', ativo: true },
  ],
  senhas: [],
  auditoria: [],
  // Ponteiro de alternância da fila: [SP] -> [SE | SG] -> [SP] -> [SE | SG]
  // 'SP' ou 'GERAL_EXAME'
  proximaPrioridadeChamada: 'SP',
  // Controle de simulação de horário (opcional, null = horário real do sistema)
  horarioSimulado: null,
};

class Database {
  constructor() {
    this.memoryData = this.load();
    // Mutex assíncrono para garantir atomicidade em chamadas concorrentes
    this.lockPromise = Promise.resolve();
  }

  load() {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return { ...INITIAL_DATA, ...parsed };
      } catch (err) {
        console.error('[DB] Erro ao carregar arquivo de banco, reiniciando com padrões:', err);
      }
    }
    this.persist(INITIAL_DATA);
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  persist(dataToSave) {
    const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(dataToSave || this.memoryData, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  }

  // Executa uma operação com lock de concorrência garantindo atomicidade
  async withLock(operation) {
    const prevLock = this.lockPromise;
    let release;
    this.lockPromise = new Promise((resolve) => {
      release = resolve;
    });

    try {
      await prevLock;
      const result = await operation(this.memoryData);
      this.persist();
      return result;
    } finally {
      release();
    }
  }

  getData() {
    return this.memoryData;
  }

  save() {
    this.persist();
  }

  reset() {
    this.memoryData = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.persist();
    return this.memoryData;
  }
}

export const db = new Database();
