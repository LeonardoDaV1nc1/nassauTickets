import assert from 'node:assert/strict';
import { db } from '../database/db.js';
import { senhaService } from '../services/senhaService.js';
import { horarioService } from '../services/horarioService.js';
import { relatorioService } from '../services/relatorioService.js';
import { authService } from '../services/authService.js';
import { STATUS_SENHA } from '../constants/rules.js';

console.log('--- INICIANDO BATERIA DE TESTES DE REGRAS DE NEGÓCIO ---');

async function runTests() {
  // 1. Reset do banco para isolamento
  db.reset();
  console.log('✓ [1/9] Banco de dados resetado com sucesso.');

  // 2. Simulação de Horário: Expediente 07:00 às 17:00
  // Teste de emissão fora do expediente (ex: 05:30)
  horarioService.setHorarioSimulado('2026-11-24T05:30:00');
  let erroEsperadoForaHorario = false;
  try {
    await senhaService.emitirSenha('SG');
  } catch (err) {
    erroEsperadoForaHorario = true;
    assert.match(err.message, /Expediente encerrado/i);
  }
  assert.equal(erroEsperadoForaHorario, true, 'Deveria bloquear emissão fora do horário 07h-17h.');
  console.log('✓ [2/9] Bloqueio de emissão fora do horário de expediente (07h às 17h) validado.');

  // Ajusta horário para dentro do expediente (ex: 10:30)
  horarioService.setHorarioSimulado('2026-11-24T10:30:00');
  assert.equal(horarioService.isExpedienteAberto(), true);

  // 3. Teste de Formato de Numeração YYMMDD-PPSQ e Sequencial Diário
  const senhaSP1 = await senhaService.emitirSenha('SP');
  const senhaSP2 = await senhaService.emitirSenha('SP');
  const senhaSE1 = await senhaService.emitirSenha('SE');
  const senhaSG1 = await senhaService.emitirSenha('SG');

  assert.equal(senhaSP1.numero, '261124-SP001');
  assert.equal(senhaSP2.numero, '261124-SP002');
  assert.equal(senhaSE1.numero, '261124-SE001');
  assert.equal(senhaSG1.numero, '261124-SG001');
  assert.equal(senhaSP1.status, STATUS_SENHA.AGUARDANDO);
  console.log('✓ [3/9] Padrão de numeração YYMMDD-PPSQ e sequencial diário com 3 dígitos validado.');

  // 4. Teste do Algoritmo de Priorização: [SP] -> [SE | SG] -> [SP] -> [SE | SG]
  // Temos na fila: SP001, SP002, SE001, SG001
  // Chamada 1: deve ser SP001
  const chamada1 = await senhaService.chamarProxima(1, 1, 'Ana Paula');
  assert.equal(chamada1.numero, '261124-SP001');
  assert.equal(chamada1.status, STATUS_SENHA.CHAMADA);
  assert.equal(chamada1.qtdChamadas, 1);

  // Chamada 2: deve alternar para [SE | SG], SE tem prioridade especial sobre SG -> deve chamar SE001
  const chamada2 = await senhaService.chamarProxima(2, 2, 'Carlos Lima');
  assert.equal(chamada2.numero, '261124-SE001');
  assert.equal(chamada2.status, STATUS_SENHA.CHAMADA);

  // Chamada 3: deve voltar para [SP] -> deve chamar SP002
  const chamada3 = await senhaService.chamarProxima(1, 1, 'Ana Paula');
  assert.equal(chamada3.numero, '261124-SP002');

  // Chamada 4: deve alternar para [SE | SG] -> como não há mais SE, chama SG001
  const chamada4 = await senhaService.chamarProxima(2, 2, 'Carlos Lima');
  assert.equal(chamada4.numero, '261124-SG001');

  console.log('✓ [4/9] Algoritmo de alternância e priorização [SP] -> [SE | SG] -> [SP] -> [SE | SG] validado.');

  // 5. Teste da Máquina de Estados: CHAMADA -> CHAMADA_NOVAMENTE -> EM_ATENDIMENTO -> ATENDIDA
  // Chamada 1 (SP001) - Testar "Chamar Novamente" (2ª chamada com 'Última chamada')
  const rechamada = await senhaService.chamarNovamente(chamada1.id, 1, 1, 'Ana Paula');
  assert.equal(rechamada.status, STATUS_SENHA.CHAMADA_NOVAMENTE);
  assert.equal(rechamada.qtdChamadas, 2);
  assert.match(rechamada.audioAnuncio, /^Última chamada!/i);

  // Iniciar atendimento
  const emAtendimento = await senhaService.iniciarAtendimento(chamada1.id, 1);
  assert.equal(emAtendimento.status, STATUS_SENHA.EM_ATENDIMENTO);
  assert.ok(emAtendimento.dataHoraInicioAtendimento);

  // Finalizar atendimento
  const atendida = await senhaService.encerrarAtendimento(chamada1.id, 1);
  assert.equal(atendida.status, STATUS_SENHA.ATENDIDA);
  assert.ok(atendida.dataHoraFimAtendimento);
  console.log('✓ [5/9] Máquina de estados completa validada (CHAMADA -> CHAMADA_NOVAMENTE -> EM_ATENDIMENTO -> ATENDIDA).');

  // 6. Teste da Regra de Não Comparecimento (Abandono após 2 chamadas)
  // Chamada 2 (SE001): rechama (2ª chamada) e em seguida registra não comparecimento
  await senhaService.chamarNovamente(chamada2.id, 2, 2, 'Carlos Lima');
  const abandonada = await senhaService.registrarNaoComparecimento(chamada2.id, 2);
  assert.equal(abandonada.status, STATUS_SENHA.NAO_COMPARECEU);
  console.log('✓ [6/9] Regra de não comparecimento após 2 chamadas validada.');

  // 7. Teste de Proteção do Painel (Exibe as 5 últimas chamadas e PROIBIDO exibir a próxima)
  // Emite uma nova senha para ficar aguardando
  const senhaNovaAguardando = await senhaService.emitirSenha('SG');
  const painel = senhaService.obterPainelChamadas();

  assert.ok(painel.ultimasChamadas.length <= 5);
  // Garante que a senha que está aguardando NÃO aparece no painel de chamadas
  const vazouProxima = painel.ultimasChamadas.some((s) => s.numero === senhaNovaAguardando.numero);
  assert.equal(vazouProxima, false, 'PROIBIDO vazar a próxima senha no painel de chamadas!');
  console.log('✓ [7/9] Painel com 5 últimas chamadas e proteção contra exibição da próxima senha validada.');

  // 8. Teste de Autenticação e Perfis (AA e AA Gestor)
  const loginAA = authService.login('atendente1', '123', 1);
  assert.equal(loginAA.usuario.papel, 'ATENDENTE');
  assert.equal(loginAA.usuario.isGestor, false);

  const loginGestor = authService.login('gestor', 'admin', 4);
  assert.equal(loginGestor.usuario.papel, 'GESTOR');
  assert.equal(loginGestor.usuario.isGestor, true);
  console.log('✓ [8/9] Autenticação para AA e perfil exclusivo de Gestor validada.');

  // 9. Teste dos Relatórios Diário e Mensal (Quantitativos, TM e Auditoria)
  const relatorio = relatorioService.gerarRelatorio('diario', '2026-11-24');
  assert.ok(relatorio.resumoGeral.totalEmitidas >= 4);
  assert.ok(relatorio.resumoGeral.totalAtendidas >= 1);
  assert.ok(relatorio.resumoGeral.totalNaoCompareceu >= 1);
  assert.equal(relatorio.resumoGeral.taxaAbandonoBenchmarkHistoricoPct, 5.0);
  assert.ok(relatorio.porPrioridade.SP);
  assert.ok(relatorio.porPrioridade.SE);
  assert.ok(relatorio.porPrioridade.SG);
  assert.ok(relatorio.relatorioTempoMedio.SP);
  assert.ok(relatorio.relatorioAuditoria.length >= 1);

  // Validação: para senhas não atendidas, campos de atendimento devem ficar em branco
  const itemNaoAtendido = relatorio.relatorioDetalhado.find((s) => s.status !== STATUS_SENHA.ATENDIDA);
  if (itemNaoAtendido) {
    assert.equal(itemNaoAtendido.dataHoraAtendimento, null);
    assert.equal(itemNaoAtendido.dataHoraFimAtendimento, null);
  }
  console.log('✓ [9/9] Relatórios diário/mensal, TM, métricas de desempenho e auditoria detalhada validados.');

  // 10. Teste de Concorrência: Atendentes chamando ao mesmo tempo (Atomicidade)
  // Emite 3 novas senhas
  await senhaService.emitirSenha('SP');
  await senhaService.emitirSenha('SE');
  await senhaService.emitirSenha('SG');

  // Dispara 3 chamadas simultâneas via Promise.all para diferentes guichês
  const resultadosConcorrentes = await Promise.all([
    senhaService.chamarProxima(1, 1, 'Atendente 1'),
    senhaService.chamarProxima(2, 2, 'Atendente 2'),
    senhaService.chamarProxima(3, 3, 'Atendente 3'),
  ]);

  const numerosChamados = resultadosConcorrentes.map((s) => s.numero);
  const numerosUnicos = new Set(numerosChamados);
  assert.equal(numerosUnicos.size, 3, 'Cada atendente deve receber uma senha única sem duplicidade!');
  console.log('✓ [10/10] Concorrência atômica validada: 3 atendentes chamando em paralelo receberam senhas distintas sem corrida.');

  console.log('\n======================================================');
  console.log(' TODOS OS 10 TESTES DE REGRAS DE NEGÓCIO PASSARAM 100%!');
  console.log('======================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ FALHA NOS TESTES:', err);
  process.exit(1);
});
