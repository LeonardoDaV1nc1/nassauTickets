// Gerenciador de Síntese de Voz (Web Speech API) com fallback e controle de áudio

class AudioService {
  constructor() {
    this.audioHabilitado = true;
    this.volume = 1.0;
    this.pitch = 1.0;
    this.rate = 0.95; // Levemente cadenciado para máxima clareza em ambiente laboratorial
    this.fallbackNotificacaoCallback = null;
    this.vozPtBr = null;
    this.filaDeChamadas = [];
    this.reproduzindo = false;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      window.speechSynthesis.onvoiceschanged = () => this.initVoices();
    }
  }

  initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const vozes = window.speechSynthesis.getVoices();
    // Procura voz nativa brasileira
    this.vozPtBr =
      vozes.find((v) => v.lang === 'pt-BR' && (v.name.includes('Luciana') || v.name.includes('Google') || v.name.includes('Maria'))) ||
      vozes.find((v) => v.lang === 'pt-BR') ||
      vozes.find((v) => v.lang.startsWith('pt')) ||
      null;
  }

  registrarCallbackVisual(callback) {
    this.fallbackNotificacaoCallback = callback;
  }

  setAudioHabilitado(habilitado) {
    this.audioHabilitado = Boolean(habilitado);
    if (!this.audioHabilitado && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.filaDeChamadas = [];
      this.reproduzindo = false;
    }
  }

  // Anuncia a senha no painel
  // Se for "Última chamada" (2ª chamada), adiciona o prefixo enfático
  anunciarChamada(senha, guiche, isUltimaChamada = false) {
    if (!senha) return;

    const tipoNome = senha.tipoNome || (senha.tipo === 'SP' ? 'Prioritária' : senha.tipo === 'SE' ? 'Retirada de Exames' : 'Geral');
    const textoBase = `${tipoNome}. Senha: ${senha.numero.replace('-', ', ')}. Dirigir-se ao guichê ${guiche || senha.guiche}.`;
    const textoFinal = isUltimaChamada ? `Última chamada! ${textoBase}` : textoBase;

    // Dispara notificação visual imediata (para acessibilidade e fallback de áudio bloqueado)
    if (this.fallbackNotificacaoCallback) {
      this.fallbackNotificacaoCallback({
        texto: textoFinal,
        numero: senha.numero,
        guiche: guiche || senha.guiche,
        tipo: senha.tipo,
        isUltimaChamada,
        timestamp: new Date().toLocaleTimeString('pt-BR'),
      });
    }

    if (!this.audioHabilitado) return;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('[Áudio] Web Speech API não suportada neste navegador.');
      return;
    }

    this.filaDeChamadas.push(textoFinal);
    this.processarFila();
  }

  processarFila() {
    if (this.reproduzindo || this.filaDeChamadas.length === 0) return;
    const texto = this.filaDeChamadas.shift();
    this.reproduzindo = true;

    try {
      window.speechSynthesis.cancel(); // Limpa chamadas pendentes antigas
      const utterance = new SpeechSynthesisUtterance(texto);
      utterance.lang = 'pt-BR';
      utterance.volume = this.volume;
      utterance.rate = this.rate;
      utterance.pitch = this.pitch;

      if (this.vozPtBr) {
        utterance.voice = this.vozPtBr;
      }

      utterance.onend = () => {
        this.reproduzindo = false;
        setTimeout(() => this.processarFila(), 250);
      };

      utterance.onerror = (e) => {
        console.warn('[Áudio] Erro ou autoplay restrito na síntese de voz:', e);
        this.reproduzindo = false;
        setTimeout(() => this.processarFila(), 250);
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error('[Áudio] Erro ao reproduzir síntese de voz:', err);
      this.reproduzindo = false;
    }
  }
}

export const audioService = new AudioService();
