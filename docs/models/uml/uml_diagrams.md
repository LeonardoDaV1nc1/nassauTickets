# 📐 Modelos e Diagramas UML

## Sistema nassauTickets • Laboratório de Análises Clínicas

---

## 1. Diagrama de Casos de Uso (Mermaid)

```mermaid
flowchart LR
    subgraph Atores
        AC["Agente Cliente (AC)"]
        AA["Agente Atendente (AA)"]
        AAG["AA Gestor"]
        AS["Agente Sistema (AS)"]
    end

    subgraph Sistema nassauTickets
        UC01["UC01: Emitir Senha (SP, SE, SG)"]
        UC02["UC02: Acompanhar Painel TV & Áudio"]
        UC03["UC03: Autenticar no Guichê"]
        UC04["UC04: Chamar Próxima Senha (Priorização)"]
        UC05["UC05: Chamar Novamente (Última Chamada)"]
        UC06["UC06: Iniciar e Finalizar Atendimento"]
        UC07["UC07: Registrar Não Comparecimento"]
        UC08["UC08: Consultar Relatórios Diário e Mensal"]
        UC09["UC09: Aferir Tempos Médios (TM) e Auditoria"]
        UC10["UC10: Controlar Expediente & Descarte"]
    end

    AC --> UC01
    AC --> UC02

    AA --> UC03
    AA --> UC04
    AA --> UC05
    AA --> UC06
    AA --> UC07

    AAG --> UC03
    AAG --> UC04
    AAG --> UC08
    AAG --> UC09
    AAG --> UC10

    UC01 -.-> AS
    UC04 -.-> AS
    UC05 -.-> AS
    UC06 -.-> AS
    UC07 -.-> AS
    UC10 -.-> AS
```

---

## 2. Diagrama de Máquina de Estados da Senha (Mermaid)

Representação estrita de todos os estados e transições operacionais da senha:

```mermaid
stateDiagram-v2
    [*] --> EMITIDA: AC solicita senha no Totem
    EMITIDA --> AGUARDANDO: AS serializa e insere na fila do dia

    AGUARDANDO --> CHAMADA: AA aciona "Chamar Próximo" (1ª chamada)
    AGUARDANDO --> DESCARTADA: AS encerra expediente às 17h (Sobras descartadas)

    CHAMADA --> CHAMADA_NOVAMENTE: AA aciona "Chamar Novamente" (2ª chamada - "Última chamada")
    CHAMADA --> EM_ATENDIMENTO: Cliente comparece e AA inicia atendimento
    CHAMADA --> NAO_COMPARECEU: Cliente ausente após chamadas

    CHAMADA_NOVAMENTE --> EM_ATENDIMENTO: Cliente comparece após última chamada
    CHAMADA_NOVAMENTE --> NAO_COMPARECEU: Cliente não comparece após 2 chamadas

    EM_ATENDIMENTO --> ATENDIDA: AA clica em "Finalizar / Encerrar Atendimento"

    ATENDIDA --> [*]: Registro imutável na auditoria
    NAO_COMPARECEU --> [*]: Arquivamento com campos de atendimento em branco
    DESCARTADA --> [*]: Arquivamento de fim de dia
```

---

## 3. Diagrama de Sequência: Chamada de Senha e Concorrência Atômica

Demonstra o tratamento com lock assíncrono para garantir que atendentes chamando quase ao mesmo tempo recebam senhas diferentes e sem colisão:

```mermaid
sequenceDiagram
    autonumber
    actor AA1 as Atendente Guichê 1
    actor AA2 as Atendente Guichê 2
    participant API as Backend (Express API)
    participant Lock as Lock Transacional (Mutex)
    participant DB as Banco de Dados
    participant TTS as Painel TV & Síntese de Voz

    Note over AA1, AA2: Ambos acionam chamada quase no mesmo instante
    AA1->>API: POST /api/senhas/chamar (Guichê 1)
    AA2->>API: POST /api/senhas/chamar (Guichê 2)

    activate API
    API->>Lock: Adquire Lock Atômico para Guichê 1
    activate Lock
    Note over Lock: Requisição do Guichê 2 aguarda liberação

    Lock->>DB: Consulta fila AGUARDANDO respeitando [SP] -> [SE | SG]
    DB-->>Lock: Retorna Senha SP (ex: 261124-SP001)
    Lock->>DB: Atualiza status = CHAMADA, guiche = 1, timestamp
    Lock-->>API: Senha SP001 alocada
    deactivate Lock

    API-->>AA1: Retorna 261124-SP001 com sucesso
    API-)TTS: Notifica Painel: "Prioritária, senha 261124-SP001, Guichê 1"

    API->>Lock: Adquire Lock Atômico para Guichê 2
    activate Lock
    Lock->>DB: Próxima prioridade: [SE | SG] (busca SE ou SG)
    DB-->>Lock: Retorna Senha SE (ex: 261124-SE001)
    Lock->>DB: Atualiza status = CHAMADA, guiche = 2, timestamp
    Lock-->>API: Senha SE001 alocada
    deactivate Lock

    API-->>AA2: Retorna 261124-SE001 com sucesso
    API-)TTS: Notifica Painel: "Retirada de Exames, senha 261124-SE001, Guichê 2"
    deactivate API
```

---

## 4. Diagrama de Arquitetura de Componentes

```mermaid
flowchart TD
    subgraph Frontend["Frontend SPA (React 18 + Vite)"]
        TotemView["TotemView (AC)"]
        PainelView["PainelView (AC) - TV & Áudio Web Speech"]
        AtendenteView["AtendenteView (AA)"]
        GestorView["GestorView (AA Gestor)"]
        SimuladorView["SimuladorView (Expediente & Concorrência)"]
        ApiClient["ApiClient (Fetch com Resiliência & Reconexão)"]
        AudioService["AudioService (TTS pt-BR com Fallback Visual)"]
    end

    subgraph Backend["Backend REST (Node.js LTS + Express)"]
        Router["API Router (/api)"]
        SenhaController["SenhaController"]
        RelatorioController["RelatorioController"]
        AuthController["AuthController"]
        SenhaService["SenhaService (Regras, Prioridade, Fila)"]
        HorarioService["HorarioService (Expediente 07h às 17h)"]
        RelatorioService["RelatorioService (TM, Auditoria, Metricas)"]
        MutexLock["Mutex Lock Assíncrono"]
        DBLayer["Data Access Layer (JSON Atômico / MySQL 8.0)"]
    end

    subgraph Persistencia["Persistência de Dados"]
        MySQL["MySQL 8.0 (InnoDB, DDL Completo)"]
        DiskJSON["Armazenamento Transacional Autocontido"]
    end

    TotemView --> ApiClient
    PainelView --> ApiClient
    PainelView --> AudioService
    AtendenteView --> ApiClient
    GestorView --> ApiClient
    SimuladorView --> ApiClient

    ApiClient --> Router
    Router --> SenhaController
    Router --> RelatorioController
    Router --> AuthController

    SenhaController --> SenhaService
    SenhaService --> HorarioService
    SenhaService --> MutexLock
    RelatorioController --> RelatorioService

    MutexLock --> DBLayer
    RelatorioService --> DBLayer
    DBLayer -.-> MySQL
    DBLayer --> DiskJSON
```
