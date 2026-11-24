# 🖥️ Especificação de Mockups e Telas

## Sistema nassauTickets • Laboratório de Análises Clínicas

---

## 1. Visão 1: Totem de Autoatendimento do Cliente (AC)
- **Objetivo:** Permitir ao paciente retirar sua senha de forma ágil, intuitiva e sem necessidade de autenticação.
- **Elementos Visuais:**
  - Cabeçalho institucional com identificação do laboratório e indicador de horário de expediente;
  - Três cartões de toque amplos e coloridos representando as categorias:
    1. **Atendimento Prioritário (SP):** Amarelo âmbar com ícone de acessibilidade (idosos, gestantes, PCDs);
    2. **Retirada de Exames (SE):** Azul royal com ícone de documento (laudos rápidos, TM &lt; 2 min);
    3. **Atendimento Geral (SG):** Verde esmeralda com ícone de estetoscópio (consultas, cadastros e coletas);
  - Ao emitir: animação de impressão com visual de comprovante térmico contendo código `YYMMDD-PPSQ`, tipo, data/hora e tempo médio de referência.

```
+-----------------------------------------------------------------------+
| 🔬 nassauTickets • Laboratório de Análises Clínicas      [09:30 Aberto]|
+-----------------------------------------------------------------------+
|                                                                       |
|               EMISSÃO DE SENHAS DE ATENDIMENTO                        |
|        Selecione o tipo de atendimento para retirar seu comprovante   |
|                                                                       |
|   +--------------------+  +--------------------+  +---------------+   |
|   | ♿ SP              |  | 📄 SE              |  | 🩺 SG         |   |
|   | Prioritário        |  | Retirada de Exames |  | Geral         |   |
|   | Idosos, gestantes..|  | Entrega rápida     |  | Triagem/coleta|   |
|   | TM: ~15 min        |  | TM: < 2 min        |  | TM: ~5 min    |   |
|   +--------------------+  +--------------------+  +---------------+   |
+-----------------------------------------------------------------------+
```

---

## 2. Visão 2: Painel de TV da Recepção (AC)
- **Objetivo:** Exibição pública em monitores para convocação dos pacientes por áudio e vídeo.
- **Elementos Visuais:**
  - Fundo escuro (*Dark Slate*) para máximo contraste e legibilidade;
  - **Lado Esquerdo (60%):** Destaque gigante da **Chamada Atual**, indicando tipo de atendimento, número da senha em tipografia *Black*, sinalizador de "Última Chamada" quando aplicável, e caixa luminosa do guichê convocador;
  - **Lado Direito (40%):** Lista vertical das **4 últimas senhas chamadas anteriormente** (com tipo, guichê e horário);
  - **Regra de Sigilo:** A próxima senha na fila nunca é exposta;
  - Controle de volume/áudio com sintetizador de voz integrado (Web Speech API).

```
+-----------------------------------------------------------------------+
| 📺 PAINEL DE CHAMADAS • Recepção Laboratorial   [🔊 Voz Ativa] [10:15]|
+-----------------------------------+-----------------------------------+
|  [●] CHAMADA ATUAL                |  ÚLTIMAS SENHAS CHAMADAS          |
|                                   |                                   |
|       [ SENHA PRIORITÁRIA ]       |  SP  261124-SP002   Guichê 2      |
|                                   |  SE  261124-SE001   Guichê 3      |
|          261124-SP003             |  SG  261124-SG001   Guichê 1      |
|                                   |  SP  261124-SP001   Guichê 1      |
|      +---------------------+      |                                   |
|      |    DIRIJA-SE AO     |      |-----------------------------------|
|      |      GUICHÊ 1       |      | 🛡️ Sigilo: Próxima senha protegida|
|      +---------------------+      |    não exibida antes da chamada.  |
+-----------------------------------+-----------------------------------+
```

---

## 3. Visão 3: Terminal de Atendimento do Guichê (AA)
- **Objetivo:** Painel de trabalho dos operadores de guichê para controle do fluxo de pacientes.
- **Elementos Visuais:**
  - Seletor do número do guichê (1 a 4) e identificação do atendente logado;
  - Cartão de estado da senha atual:
    - Se guichê livre: botão destacado *"Chamar Próxima Senha da Fila"*;
    - Se senha chamada: botões dinâmicos conforme a máquina de estados:
      - *"Chamar Novamente"* (disponível até 2 chamadas);
      - *"Iniciar Atendimento"* (transiciona para `EM_ATENDIMENTO`);
      - *"Finalizar Atendimento"* (transiciona para `ATENDIDA` e grava auditoria);
      - *"Não Compareceu"* (transiciona para `NAO_COMPARECEU`);
  - Painel de disponibilidade da fila (quantitativo por categoria sem expor dados nominais).

```
+-----------------------------------------------------------------------+
| 👩‍⚕️ TERMINAL DO GUICHÊ   Guichê: [Guichê 01 ▼]   Atendente: Ana Paula |
+-----------------------------------+-----------------------------------+
|  SENHA EM ATENDIMENTO NO GUICHÊ 1 |  DISPONIBILIDADE NA FILA          |
|                                   |                                   |
|  Tipo: Prioritária (SP)           |  Total Aguardando: 6              |
|  Senha: 261124-SP003              |  - Prioritárias (SP): 2           |
|  Chamadas: 1 de 2                 |  - Retirada Exames (SE): 1        |
|                                   |  - Gerais (SG): 3                 |
|  [📢 Chamar Novamente]            |                                   |
|  [▶️ Iniciar Atendimento]         |  Regra de Priorização:            |
|  [✅ Finalizar Atendimento]       |  [SP] -> [SE | SG] -> [SP]        |
|  [🚫 Não Compareceu]              |                                   |
+-----------------------------------+-----------------------------------+
```

---

## 4. Visão 4: Módulo Gerencial e Auditoria (AA Gestor)
- **Objetivo:** Gestão estratégica, aferição de tempos médios (TM) e controle de auditoria laboratorial.
- **Abas Disponíveis:**
  1. **Resumo & Quantitativos:** Cards de totais de emitidas, atendidas, taxa de abandono (benchmark ~5%) e tabela quantitativa por prioridade (`SP`, `SE`, `SG`);
  2. **Tempos Médios (TM):** Comparativo do TM apurado vs. TM de referência do edital com indicadores de conformidade;
  3. **Relatório Detalhado:** Listagem completa com regra de campos em branco para atendimentos não realizados;
  4. **Auditoria Geral:** Trilha de auditoria completa com timestamps da 1ª chamada, 2ª chamada, início e término.

---

## 5. Visão 5: Simulador de Expediente e Concorrência
- **Objetivo:** Facilitar a avaliação dos requisitos do edital:
  - Controle de horário simulado (ex.: testar 09h30 aberto vs. 17h15 fechado);
  - Encerramento do expediente com descarte automático de senhas remanescentes na fila;
  - Teste de concorrência com 1 clique (disparo simultâneo via `Promise.all` para múltiplos guichês comprovando a atomicidade e ausência de corridas).
