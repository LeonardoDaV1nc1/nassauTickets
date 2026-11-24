# 🗄️ Modelo Entidade-Relacionamento (MER)

## Sistema nassauTickets • Laboratório de Análises Clínicas

---

## 1. Diagrama Entidade-Relacionamento (Mermaid)

```mermaid
erDiagram
    TB_USUARIOS ||--o{ TB_SENHAS : "atende"
    TB_USUARIOS ||--o{ TB_AUDITORIA_ATENDIMENTOS : "registrado_por"
    TB_GUICHES ||--o{ TB_SENHAS : "alocado_em"
    TB_GUICHES ||--o{ TB_AUDITORIA_ATENDIMENTOS : "ocorre_em"
    TB_SENHAS ||--|| TB_AUDITORIA_ATENDIMENTOS : "gera_historico"

    TB_USUARIOS {
        int id PK "Identificador único"
        string login UK "Nome de usuário exclusivo"
        string senha_hash "Senha de acesso criptografada"
        string nome "Nome completo do atendente"
        string papel "Papel: ATENDENTE ou GESTOR"
        int guiche_padrao "Guichê habitual de atuação"
        boolean ativo "Indicador de cadastro ativo"
        timestamp criado_em "Data de criação do registro"
    }

    TB_GUICHES {
        int numero PK "Número físico do guichê (1 a 4)"
        string nome "Identificação funcional do guichê"
        boolean ativo "Disponibilidade operacional"
    }

    TB_SENHAS {
        int id PK "Identificador sequencial interno"
        string numero UK "Código da senha: YYMMDD-PPSQ"
        date data_referencia "Data para controle do reinício diário SQ"
        string tipo "Tipo: SP, SE ou SG"
        int sequencial "Sequencial numérico diário (SQ)"
        string status "Status atual na máquina de estados"
        int qtd_chamadas "Contador de chamadas realizadas (0, 1 ou 2)"
        timestamp data_hora_emissao "Momento de emissão no Totem"
        timestamp data_hora_chamada1 "Horário da 1ª chamada"
        timestamp data_hora_chamada2 "Horário da 2ª chamada (rechamada)"
        timestamp data_hora_inicio_atendimento "Horário de início do atendimento"
        timestamp data_hora_fim_atendimento "Horário de conclusão do atendimento"
        int guiche FK "Guichê que efetuou a chamada"
        int atendente_id FK "Atendente responsável pela chamada"
        int tempo_espera_segundos "Duração da espera em segundos"
        int tempo_atendimento_segundos "Duração do atendimento em segundos"
    }

    TB_AUDITORIA_ATENDIMENTOS {
        int id PK "Identificador do registro de auditoria"
        int senha_id FK "Chave estrangeira da senha atendida"
        string numero_senha "Número da senha auditada"
        string tipo_senha "Tipo: SP, SE ou SG"
        int atendente_id FK "Atendente responsável"
        string atendente_nome "Nome do atendente na época da ação"
        int guiche "Guichê onde ocorreu a ação"
        timestamp horario_emissao "Horário de emissão da senha"
        timestamp horario_chamada1 "Horário da 1ª chamada"
        timestamp horario_chamada2 "Horário da 2ª chamada"
        timestamp horario_inicio "Horário de início do atendimento"
        timestamp horario_fim "Horário de término do atendimento"
        string status_final "Status final: ATENDIDA, NAO_COMPARECEU ou DESCARTADA"
        int duracao_espera_segundos "Tempo apurado de espera"
        int duracao_atendimento_segundos "Tempo apurado de atendimento"
        timestamp registrado_em "Timestamp imutável de auditoria"
    }
```

---

## 2. Dicionário de Dados

### 2.1 Tabela `tb_usuarios`
Armazena os Agentes Atendentes (AA) e o Agente Gestor.
- **`id`** (INT, PK, AUTO_INCREMENT): Identificador único do usuário.
- **`login`** (VARCHAR(50), UK, NOT NULL): Nome de acesso no login (ex.: `atendente1`, `gestor`).
- **`senha_hash`** (VARCHAR(255), NOT NULL): Credencial de segurança.
- **`nome`** (VARCHAR(100), NOT NULL): Nome completo do atendente.
- **`papel`** (ENUM('ATENDENTE', 'GESTOR'), NOT NULL): Perfil de acesso RBAC. O laboratório possui múltiplos atendentes e **um único gestor**.
- **`guiche_padrao`** (INT, NULL): Guichê padrão associado ao operador.
- **`ativo`** (BOOLEAN, DEFAULT TRUE): Estado do usuário no sistema.

### 2.2 Tabela `tb_guiches`
Representa as posições físicas de atendimento no laboratório de análises clínicas.
- **`numero`** (INT, PK): Número do guichê (ex.: 1, 2, 3, 4).
- **`nome`** (VARCHAR(50), NOT NULL): Descrição do guichê (ex.: `Guichê 01 - Coleta e Triagem`).
- **`ativo`** (BOOLEAN, DEFAULT TRUE): Se o guichê está apto para receber atendimentos.

### 2.3 Tabela `tb_senhas`
Entidade central do ciclo de triagem e atendimento.
- **`id`** (INT, PK, AUTO_INCREMENT): Identificador do registro.
- **`numero`** (VARCHAR(20), UK, NOT NULL): Formato `YYMMDD-PPSQ` (ex.: `261124-SP001`).
- **`data_referencia`** (DATE, NOT NULL): Data para particionamento do sequencial diário `SQ`.
- **`tipo`** (ENUM('SP', 'SE', 'SG'), NOT NULL): Prioridade da senha.
- **`sequencial`** (INT, NOT NULL): Número ordinal no dia para o tipo específico.
- **`status`** (ENUM, NOT NULL): `EMITIDA`, `AGUARDANDO`, `CHAMADA`, `CHAMADA_NOVAMENTE`, `EM_ATENDIMENTO`, `ATENDIDA`, `NAO_COMPARECEU`, `DESCARTADA`.
- **`qtd_chamadas`** (INT, DEFAULT 0): Número de vezes que o guichê convocou a senha (máximo 2).
- **`data_hora_emissao`** (TIMESTAMP, NOT NULL): Timestamp de geração pelo AC no Totem.
- **`data_hora_chamada1`** (TIMESTAMP, NULL): Timestamp da 1ª chamada pelo AA.
- **`data_hora_chamada2`** (TIMESTAMP, NULL): Timestamp da 2ª chamada (rechamada).
- **`data_hora_inicio_atendimento`** (TIMESTAMP, NULL): Timestamp de início do atendimento físico.
- **`data_hora_fim_atendimento`** (TIMESTAMP, NULL): Timestamp de conclusão ou abandono.
- **`guiche`** (INT, FK, NULL): Referência ao guichê convocador.
- **`atendente_id`** (INT, FK, NULL): Referência ao atendente responsável.
- **`tempo_espera_segundos`** (INT, NULL): $\text{data\_hora\_chamada1} - \text{data\_hora\_emissao}$.
- **`tempo_atendimento_segundos`** (INT, NULL): $\text{data\_hora\_fim\_atendimento} - \text{data\_hora\_inicio\_atendimento}$.

### 2.4 Tabela `tb_auditoria_atendimentos`
Registro imutável para rastreabilidade de compliance e relatórios do AA Gestor.
- Contém a foto dos horários de cada etapa do atendimento para aferição do Tempo Médio (TM) e responsabilização de operadores.
- **Regra de Apresentação:** Para senhas não atendidas (`NAO_COMPARECEU` ou `DESCARTADA`), os campos referentes ao atendimento (`horario_inicio`, `horario_fim`, `duracao_atendimento_segundos`) permanecem estritamente nulos/em branco.
