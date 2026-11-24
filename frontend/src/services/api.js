const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

class ApiClient {
  constructor() {
    this.isOnline = true;
    this.listeners = new Set();
  }

  onStatusChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyStatus(online) {
    if (this.isOnline !== online) {
      this.isOnline = online;
      this.listeners.forEach((cb) => cb(online));
    }
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6s timeout

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      clearTimeout(timeoutId);

      this.notifyStatus(true);

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMsg = data?.erro || data?.mensagem || `Erro ${response.status}: Falha na comunicação com a API.`;
        throw new Error(errorMsg);
      }

      return data;
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError' || err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        this.notifyStatus(false);
        throw new Error('Servidor backend indisponível ou fora do ar. Tentando reconexão...');
      }
      throw err;
    }
  }

  // 1. Totem AC
  emitirSenha(tipo) {
    return this.request('/senhas/emitir', {
      method: 'POST',
      body: JSON.stringify({ tipo }),
    });
  }

  // 2. Painel AC
  obterPainel() {
    return this.request('/senhas/painel');
  }

  // 3. Guichê AA
  chamarProxima(guiche, atendenteId, atendenteNome) {
    return this.request('/senhas/chamar', {
      method: 'POST',
      body: JSON.stringify({ guiche, atendenteId, atendenteNome }),
    });
  }

  chamarNovamente(senhaId, guiche, atendenteId, atendenteNome) {
    return this.request(`/senhas/${senhaId}/chamar-novamente`, {
      method: 'POST',
      body: JSON.stringify({ guiche, atendenteId, atendenteNome }),
    });
  }

  iniciarAtendimento(senhaId, atendenteId) {
    return this.request(`/senhas/${senhaId}/iniciar`, {
      method: 'POST',
      body: JSON.stringify({ atendenteId }),
    });
  }

  encerrarAtendimento(senhaId, atendenteId) {
    return this.request(`/senhas/${senhaId}/encerrar`, {
      method: 'POST',
      body: JSON.stringify({ atendenteId }),
    });
  }

  registrarNaoComparecimento(senhaId, atendenteId) {
    return this.request(`/senhas/${senhaId}/nao-compareceu`, {
      method: 'POST',
      body: JSON.stringify({ atendenteId }),
    });
  }

  obterStatusGuiche(guiche, atendenteId) {
    return this.request(`/senhas/atendente/guiche/${guiche}${atendenteId ? `?atendenteId=${atendenteId}` : ''}`);
  }

  // 4. Gestor AA
  obterRelatorios(periodo = 'diario', data = '') {
    const q = new URLSearchParams({ periodo });
    if (data) q.set('data', data);
    return this.request(`/relatorios?${q.toString()}`);
  }

  // 5. Auth
  login(login, senha, guiche) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, senha, guiche }),
    });
  }

  listarGuiches() {
    return this.request('/auth/guiches');
  }

  // 6. Sistema / Expediente
  obterStatusSistema() {
    return this.request('/sistema/status');
  }

  definirHorarioSimulado(isoStringOuNull) {
    return this.request('/sistema/horario-simulado', {
      method: 'POST',
      body: JSON.stringify({ isoStringOuNull }),
    });
  }

  encerrarExpediente() {
    return this.request('/senhas/expediente/encerrar', {
      method: 'POST',
    });
  }

  resetarBanco() {
    return this.request('/sistema/reset', {
      method: 'POST',
    });
  }
}

export const api = new ApiClient();
