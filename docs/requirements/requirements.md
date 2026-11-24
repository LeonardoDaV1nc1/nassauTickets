# 📋 Especificação de Requisitos e Regras de Negócio

## Sistema nassauTickets • Laboratório de Análises Clínicas

---

## 1. Visão Geral do Sistema
O **nassauTickets** é uma solução completa de controle, triagem e gerenciamento de fluxo de atendimento para Laboratórios de Análises Clínicas. O sistema automatiza o ciclo completo do atendimento laboratorial: desde a emissão autônoma no totem, anúncio sincronizado no painel de TV por síntese de voz (TTS), atendimento nos guichês físicos, até auditoria detalhada e emissão de relatórios gerenciais com cálculo de tempos médios (TM).

---

## 2. Atores do Sistema (Agentes)

| Sigla | Agente | Papel e Responsabilidades |
| :---: | :--- | :--- |
| **AC** | **Agente Cliente** | Paciente ou acompanhante que interage de forma anônima no Totem de Autoatendimento para emitir senhas e acompanha as convocações no Painel de TV. |
| **AA** | **Agente Atendente** | Profissional de recepção/triagem/coleta que realiza login, atua em um guichê e executa as ações de chamada, rechamada, início e término do atendimento. |
| **AA Gestor** | **Agente Atendente Gestor** | Único perfil de atendente com privilégios administrativos adicionais para acesso a relatórios diários/mensais, indicadores de desempenho, auditoria e controle de expediente. |
| **AS** | **Agente Sistema** | Mecanismo autônomo do backend responsável pela persistência, numeração serializada diária, algoritmo de priorização, controle do expediente (07h às 17h), locks de concorrência e descarte de fila. |

---

## 3. Tipos de Senha e Parâmetros Operacionais

| Código | Denominação | Descrição e Critérios de Enquadramento | Tempo Médio de Referência (TM) |
| :---: | :--- | :--- | :--- |
| **SP** | **Senha Prioritária** | Atendimento prioritário por lei (idosos 60+, gestantes, lactantes, pessoas com deficiência e pessoas com crianças de colo). | **15 minutos** (com variação aleatória de até ± 5 minutos: faixa de 10 a 20 min). |
| **SE** | **Retirada de Exames** | Prioridade operacional especial para entrega rápida de resultados e laudos prontos de exames. | **Inferior a 2 minutos** (distribuição típica: ~1 min em 95% dos casos e ~5 min em 5%). |
| **SG** | **Senha Geral** | Atendimento convencional para cadastro de pacientes e triagem para coletas de sangue e exames gerais. | **5 minutos** (com variação aleatória de até ± 3 minutos: faixa de 2 a 8 min). |

### Padrão Obrigatório de Numeração: `YYMMDD-PPSQ`
- `YY`: 2 dígitos do ano corrente (ex.: `26`);
- `MM`: 2 dígitos do mês corrente (ex.: `11`);
- `DD`: 2 dígitos do dia corrente (ex.: `24`);
- `PP`: Sigla do tipo de atendimento (`SP`, `SE` ou `SG`);
- `SQ`: Sequência numérica iniciada em `001`, incrementada sequencialmente e **reiniciada diariamente à meia-noite para cada tipo de senha**.
- *Exemplos:* `261124-SP001`, `261124-SE001`, `261124-SG001`.

---

## 4. Regras de Negócio (RN)

- **RN01 - Sequência de Chamada por Prioridade:**  
  A cada novo atendimento, o sistema aplica rigorosamente o ciclo de alternância:  
  $$\mathbf{[SP] \rightarrow [SE \mid SG] \rightarrow [SP] \rightarrow [SE \mid SG]}$$  
  - Quando a prioridade esperada for `[SP]`: busca a senha mais antiga da fila `SP`. Se a fila `SP` estiver vazia, o sistema decide automaticamente atendendo a fila `SE` (retirada rápida) ou `SG`.
  - Quando a prioridade esperada for `[SE | SG]`: busca primeiro `SE` (prioridade operacional especial de laudos rápidos); se não houver `SE`, busca `SG`. Se ambas estiverem vazias, recorre à fila `SP`.
- **RN02 - Polivalência dos Guichês:**  
  Qualquer guichê ativo pode atender qualquer tipo de senha (`SP`, `SE` ou `SG`).
- **RN03 - Horário de Expediente (07:00 às 17:00):**  
  - Novas senhas só podem ser emitidas entre as 07h00min e 17h00min.
  - Atendimentos já iniciados (`EM_ATENDIMENTO`) devem ser concluídos e finalizados normalmente pelo AA.
  - Senhas que sobrarem na fila (`AGUARDANDO`) ao encerramento do expediente devem ser descartadas (`DESCARTADA`).
- **RN04 - Regra de Abandono / Não Comparecimento:**  
  O cliente tem direito a no máximo **2 chamadas** (chamada inicial + 1 rechamada via botão "Chamar Novamente"). Se após a 2ª chamada o paciente não comparecer ao guichê, a senha é marcada como `NÃO_COMPARECEU` e arquivada, avançando o guichê para a próxima senha da fila. Historicamente, cerca de **5%** das senhas emitidas incorrem em não comparecimento.
- **RN05 - Máquina de Estados Estrita:**  
  A senha percorre as seguintes transições formais:  
  `EMITIDA` $\rightarrow$ `AGUARDANDO` $\rightarrow$ `CHAMADA` $\rightarrow$ `CHAMADA_NOVAMENTE` $\rightarrow$ `EM_ATENDIMENTO` $\rightarrow$ `ATENDIDA`, além do estado terminal de exceção `NÃO_COMPARECEU` e `DESCARTADA`.
- **RN06 - Sigilo da Fila no Painel:**  
  O Painel de TV exibe **exclusivamente as 5 últimas senhas chamadas**. É expressamente proibido vazar ou expor a próxima senha na fila antes de ela ser efetivamente acionada no guichê.
- **RN07 - Síntese de Voz e "Última Chamada":**  
  Ao chamar uma senha, o painel vocaliza o tipo, o número e o guichê. Ao acionar "Chamar Novamente", a vocalização deve ser obrigatoriamente precedida pela locução: *"Última chamada!"*.

---

## 5. Requisitos Funcionais (RF)

| ID | Requisito Funcional | Ator |
| :---: | :--- | :---: |
| **RF01** | Emitir senha no totem com identificação do tipo (`SP`, `SE`, `SG`) sem exigir autenticação do cliente. | AC |
| **RF02** | Gerar numeração serializada diária no padrão `YYMMDD-PPSQ`. | AS |
| **RF03** | Exibir comprovante de senha contendo código, tipo, horário de emissão e tempo médio de referência. | AC |
| **RF04** | Exibir painel de TV com destaque para a chamada atual e histórico das 4 últimas chamadas anteriores. | AC |
| **RF05** | Reproduzir áudio por síntese de voz (TTS) no painel com anúncio de prioridade, número e guichê. | AS / AC |
| **RF06** | Autenticar atendente (AA) com credenciais e seleção de guichê de atuação. | AA |
| **RF07** | Permitir ao atendente convocar a próxima senha conforme a regra $[SP] \rightarrow [SE \mid SG]$. | AA |
| **RF08** | Permitir rechamar a senha atual (2ª chamada), atualizando o estado para `CHAMADA_NOVAMENTE` e anunciando "Última chamada!". | AA |
| **RF09** | Permitir iniciar o atendimento da senha, transicionando o estado para `EM_ATENDIMENTO`. | AA |
| **RF10** | Permitir concluir e encerrar o atendimento, gravando timestamps na auditoria e calculando tempos de espera e atendimento. | AA |
| **RF11** | Permitir registrar não comparecimento após esgotamento das chamadas, transicionando para `NÃO_COMPARECEU`. | AA |
| **RF12** | Gerar relatórios diários e mensais com quantitativo geral e por prioridade de senhas emitidas e atendidas. | AA Gestor |
| **RF13** | Exibir relatório detalhado de senhas (com campos de atendimento estritamente em branco para senhas não atendidas). | AA Gestor |
| **RF14** | Exibir relatório de Tempo Médio (TM) apurado em relação aos parâmetros de referência do edital. | AA Gestor |
| **RF15** | Exibir relatório de auditoria completo contendo AA, guichê, senha, horários da 1ª chamada, 2ª chamada, início e término. | AA Gestor |
| **RF16** | Fornecer simulador de horário e expediente para testes dentro e fora do horário comercial (07h às 17h) e descarte de fila. | AA Gestor / AS |

---

## 6. Requisitos Não Funcionais (RNF)

- **RNF01 - Concorrência e Atomicidade:** O backend deve empregar mecanismos de lock transacional/mutex para garantir que, caso múltiplos atendentes cliquem em "Chamar Próximo" no mesmo milissegundo, cada atendente receba uma senha única e válida sem duplicidade ou colisão de estado.
- **RNF02 - Desempenho e Latência:** O tempo de resposta para emissão de senha e transição de estado da fila deve ser inferior a 150ms sob carga operacional típica.
- **RNF03 - Disponibilidade e Resiliência:** Caso a conexão com o backend seja interrompida, o frontend não deve travar nem perder dados visuais: deve manter em tela as últimas 5 senhas conhecidas, apresentar badge de alerta visual e tentar reconectar automaticamente a cada 3 a 5 segundos.
- **RNF04 - Portabilidade e Zero-Lock-In:** O sistema deve executar com comandos universais (`npm install` e `npm start` / `npm run dev`) tanto em ambientes macOS, Linux e Windows, suportando MySQL 8.0 e persistência transacional autocontida para avaliação ágil sem travar o avaliador.
- **RNF05 - Segurança e RBAC:** Controle de acesso baseado em papéis (RBAC): o Agente Cliente não possui acesso a comandos de guichê; atendentes comuns não acessam relatórios e configurações de expediente; apenas o AA Gestor possui privilégios de gestão.
- **RNF06 - LGPD (Privacidade por Design):** O totem opera de modo completamente anônimo. Não são coletados CPF, nome ou prontuário médico na fila de triagem, cumprindo os princípios de minimização e necessidade da Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
- **RNF07 - Acessibilidade:** Conformidade com padrões WCAG 2.1 AA: contraste visual adequado de cores, suporte completo a sintetizador de voz (Web Speech API) para deficientes visuais e banner visual de chamada para deficientes auditivos.
