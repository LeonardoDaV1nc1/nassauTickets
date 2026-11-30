

https://github.com/user-attachments/assets/78a5d4f4-1b20-465c-bfe4-2c674d624f7b



# 🎫 nassauTickets • Sistema de Controle de Atendimento Laboratorial

> **Fase 2 - FINAL:** Sistema de Controle, Triagem e Gestão de Atendimento para Laboratório de Análises Clínicas, desenvolvido com arquitetura cliente-servidor, interface web reativa em React, backend RESTful de alta performance, síntese de voz (TTS) para chamadas e auditoria gerencial completa.

---

## 👥 Membros

| Nome Completo | Matrícula | Papel na Equipe |
| :--- | :---: | :--- |
| **Leonardo da Vinci Leite Xavier** | `01895087` | **Scrum Master** |
| **Danillo da Silva Gomes** | `01799496` | **Desenvolvedor** |
| **Tiago Henrique Gonçalves de Souza** | `01905070` | **Desenvolvedor** |
| **Marcos Avelino Martins** | `01050428` | **Documentador** |
| **Victo Diogo Figueiredo de Andrade** | `01910545` | **Testador** |

---

## 🎯 1. Descrição e Objetivo
O **nassauTickets** tem por objetivo automatizar de ponta a ponta o atendimento de um **Laboratório de Análises Clínicas**, garantindo cumprimento rigoroso da legislação de atendimento prioritário, eficiência operacional no fluxo de coleta de exames e laudos, rastreabilidade via auditoria e inteligência gerencial através de relatórios de desempenho e tempos médios (TM).

### Os 3 Agentes do Sistema
- **AC (Agente Cliente):** Interage de forma autônoma e anônima no **Totem de Autoatendimento** para emitir senhas e acompanha as convocações pelo **Painel de Chamadas TV**;
- **AA (Agente Atendente):** Autentica-se no sistema, atua em um guichê e gerencia o fluxo de atendimento (chamar, rechamar com aviso de última chamada, iniciar e concluir). Um único AA possui o perfil ampliado de **Gestor** (com acesso exclusivo a relatórios e configurações de expediente);
- **AS (Agente Sistema):** Núcleo backend que processa regras de priorização, sequenciamento diário, controle de expediente (07h às 17h), locks atômicos contra concorrência e geração de trilhas de auditoria.

---

## 🛠️ 2. Tecnologias Utilizadas

### Frontend (`frontend/`)
- **React 18** com JSX moderno e modular;
- **Vite** para build ultrarrápido e Hot Module Replacement (HMR);
- **Web Speech API** (síntese de voz em português nativo com fallback visual);
- **Hooks Reativos:** `useState`, `useEffect`, `useRef`;
- **Arquitetura de Serviços:** Cliente API resiliente com reconexão automática e tolerância a falhas;
- **CSS3 Acessível:** Design responsivo, alto contraste (WCAG 2.1 AA) e paleta clínica.

### Backend (`backend/`)
- **Node.js LTS** (Express 4);
- **Arquitetura RESTful** padronizada em JSON;
- **CORS** habilitado para integração multiplataforma;
- **Persistência Transacional:** Camada estruturada com suporte nativo a **MySQL 8.0** e armazenamento com escrita atômica para avaliação ágil sem necessidade de subir contêineres externos;
- **Lock Atômico Assíncrono (Mutex):** Prevenção de race condition em chamadas simultâneas.

---

## 💡 3. Justificativa Técnica da Escolha do Backend

A equipe optou pelo **Node.js LTS com Express** pelos seguintes fundamentos técnicos:
1. **Desempenho Orientado a Eventos (Non-blocking I/O):** Sistemas de filas de espera e notificação em tempo real demandam baixo overhead por conexão e alta vazão para chamadas frequentes de polling/atualização de estado do painel;
2. **Ecossistema Unificado (Full-Stack JavaScript):** Compartilhamento semântico de contratos de dados, regras de negócio e tipagens com o frontend em React, reduzindo o tempo de ciclo da equipe (*lead time*) e facilitando manutenção;
3. **Resolução Elegante do Desafio da Concorrência:** O event loop de thread única aliado a Mutex assíncrono viabiliza operações atômicas de transição de estado da fila sem sobrecarga de deadlock de banco ou consumo excessivo de memória;
4. **Portabilidade e Facilidade de Execução pelo Avaliador:** Permite execução imediata em qualquer sistema operacional (macOS, Linux, Windows) com um simples `npm start`, sem exigir instalação de JDK 21 ou configuração prévia de instâncias de banco de dados pesadas, fornecendo ao mesmo tempo os scripts DDL equivalentes para MySQL 8.0 em `docs/mer/schema.sql`.

---

## 🏛️ 4. Arquitetura e Regras de Negócio

### 4.1 Estrutura de Pastas Obrigatória (Ordem Alfabética na Raiz)
```
nassauTickets/
├── backend/                   # API REST, controladores, serviços, regras e testes
│   ├── src/
│   │   ├── constants/         # Parâmetros de regras de negócio e tempos médios
│   │   ├── controllers/       # Controladores de senhas, relatórios e autenticação
│   │   ├── database/          # Persistência estruturada e DDL MySQL 8.0
│   │   ├── routes/            # Definição das rotas REST (/api)
│   │   ├── services/          # Máquina de estados, priorização, expediente e auditoria
│   │   ├── tests/             # Bateria de testes de regras de negócio e concorrência
│   │   └── server.js          # Ponto de entrada do servidor Express
│   └── package.json
├── docs/                      # Documentação completa de engenharia de software
│   ├── branding/              # Identidade visual, paleta de cores e diretrizes
│   ├── mer/                   # Modelo Entidade-Relacionamento e schema MySQL 8.0
│   ├── mockups/               # Especificação visual das 4 visões do sistema
│   ├── models/uml/            # Diagramas UML (Casos de Uso, Sequência e Estados)
│   └── requirements/          # Requisitos funcionais, regras de negócio, LGPD, etc.
├── frontend/                  # Aplicação SPA em React
│   ├── src/
│   │   ├── components/        # Componentes modulares (Navbar, Banners, Modais)
│   │   ├── constants/         # Constantes visuais e parâmetros de interface
│   │   ├── pages/             # Telas: Totem, Painel TV, Guichê, Gestor e Simulador
│   │   ├── services/          # Cliente API com resiliência e síntese de voz (TTS)
│   │   ├── App.css            # Estilização completa e acessível
│   │   └── App.jsx            # Roteamento e orquestração de estados globais
│   ├── package.json
│   └── vite.config.js
├── .gitignore                 # Configurado para Node.js, builds e dependências
├── LICENSE                    # Licença MIT
└── README.md                  # Documentação central do projeto
```

### 4.2 Tipos de Senha e Sequenciamento Diário (`YYMMDD-PPSQ`)
- **`SP` (Prioritária):** Maior prioridade legal. Tempo Médio (TM) de referência: **15 min (± 5 min)**;
- **`SE` (Retirada de Exames):** Prioridade operacional especial para entrega rápida de laudos. TM de referência: **&lt; 2 min** (~1 min em 95% e 5 min em 5%);
- **`SG` (Geral):** Triagem e cadastro. TM de referência: **5 min (± 3 min)**;
- **Formato:** `YYMMDD-PPSQ` (ex.: `261124-SP001`, `261124-SE001`), onde `SQ` é reiniciado diariamente para cada categoria.

### 4.3 Algoritmo de Priorização Estrito
O sistema segue a alternância:
$$\mathbf{[SP] \rightarrow [SE \mid SG] \rightarrow [SP] \rightarrow [SE \mid SG]}$$
Se a fila esperada estiver vazia, o sistema decide automaticamente avançando na hierarquia sem travar o guichê.

### 4.4 Máquina de Estados da Senha
$$\text{EMITIDA} \longrightarrow \text{AGUARDANDO} \longrightarrow \text{CHAMADA} \longrightarrow \text{CHAMADA\_NOVAMENTE} \longrightarrow \text{EM\_ATENDIMENTO} \longrightarrow \text{ATENDIDA}$$
- **Abandono:** Se o cliente não comparecer após 2 chamadas (1ª chamada + "Chamar Novamente"), a senha transiciona para `NÃO_COMPARECEU`. O sistema reflete nos relatórios o benchmark histórico de ~5% de abandono.
- **Expediente (07:00 às 17:00):** Ao bater 17h, novas emissões são bloqueadas e senhas remanescentes em `AGUARDANDO` são marcadas como `DESCARTADA`. Atendimentos em andamento são finalizados normalmente.

### 4.5 Sigilo e Painel de Chamadas
- O painel exibe **apenas as 5 últimas senhas chamadas**;
- **É estritamente proibido exibir a próxima senha na fila antes de ser chamada**.

---

## 🚀 5. Instruções de Instalação e Execução

### Pré-requisitos
- Node.js instalado (versão 18 ou superior);
- Gerenciador de pacotes `npm`.

### 5.1 Executando o Backend
Abra um terminal na raiz do projeto:
```bash
# 1. Acesse a pasta do backend
cd backend

# 2. Instale as dependências (caso seja a primeira vez)
npm install

# 3. Inicie o servidor da API (porta 8080)
npm start
```
> O backend iniciará em `http://localhost:8080` com a API REST disponível.

### 5.2 Executando o Frontend
Em um segundo terminal, na raiz do projeto:
```bash
# 1. Acesse a pasta do frontend
cd frontend

# 2. Instale as dependências (caso seja a primeira vez)
npm install

# 3. Inicie a aplicação React com Vite
npm run dev
```
> O frontend estará acessível em `http://localhost:5173`.

---

## 🧪 6. Testes Automatizados

O repositório possui uma suíte completa de testes unitários e de integração validando todas as 10 regras de negócio críticas do sistema (expediente, numeração diária, máquina de estados, priorização, abandono, sigilo do painel, concorrência atômica e relatórios).

Para executar os testes:
```bash
cd backend
npm test
```
**Resultado esperado:**
```
--- INICIANDO BATERIA DE TESTES DE REGRAS DE NEGÓCIO ---
✓ [1/9] Banco de dados resetado com sucesso.
✓ [2/9] Bloqueio de emissão fora do horário de expediente (07h às 17h) validado.
✓ [3/9] Padrão de numeração YYMMDD-PPSQ e sequencial diário com 3 dígitos validado.
✓ [4/9] Algoritmo de alternância e priorização [SP] -> [SE | SG] -> [SP] -> [SE | SG] validado.
✓ [5/9] Máquina de estados completa validada (CHAMADA -> CHAMADA_NOVAMENTE -> EM_ATENDIMENTO -> ATENDIDA).
✓ [6/9] Regra de não comparecimento após 2 chamadas validada.
✓ [7/9] Painel com 5 últimas chamadas e proteção contra exibição da próxima senha validada.
✓ [8/9] Autenticação para AA e perfil exclusivo de Gestor validada.
✓ [9/9] Relatórios diário/mensal, TM, métricas de desempenho e auditoria detalhada validados.
✓ [10/10] Concorrência atômica validada: 3 atendentes chamando em paralelo receberam senhas distintas sem corrida.

======================================================
 TODOS OS 10 TESTES DE REGRAS DE NEGÓCIO PASSARAM 100%!
======================================================
```

---

## 🔑 7. Credenciais de Acesso (Demonstração / Avaliação)

O sistema possui botões de preenchimento automático na tela de login para avaliação imediata:
- **Atendente Guichê 1:** Usuário: `atendente1` | Senha: `123`
- **Atendente Guichê 2:** Usuário: `atendente2` | Senha: `123`
- **Atendente Guichê 3:** Usuário: `atendente3` | Senha: `123`
- **AA Gestor (Acesso Total a Relatórios):** Usuário: `gestor` | Senha: `admin`

---

## 🌿 8. Fluxo Git e Branches

O projeto segue as diretrizes do GitFlow:
- **`dev`:** Branch de desenvolvimento contínuo, onde todos os commits semânticos (`feat:`, `fix:`, `docs:`, `chore:`) foram consolidados;
- **`main`:** Branch principal e estável de produção, recebendo o merge final da `dev`.

### Comandos para Merge Final da `dev` para a `main`:
```bash
# 1. Garante que todas as alterações estão commitadas na dev
git checkout dev
git status

# 2. Alterna para a main e faz o merge da dev
git checkout main
git merge dev

# 3. Envia para o repositório público no GitHub
git push origin main
git push origin dev
```

---

## 📄 Licença
Distribuído sob a licença **MIT**. Veja o arquivo `LICENSE` para mais detalhes.
