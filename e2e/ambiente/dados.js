/**
 * Dados próprios dos testes E2E, depois de `npm run dados-exemplo` (F11):
 * - um WhatsApp fictício nas configurações (o botão "Combinar pagamento" só aparece com ele);
 * - um aluno por cenário e por projeto do Playwright (telemóvel e desktop), para os testes
 *   poderem correr em paralelo sem se cruzarem;
 * - para o cenário "estudar", um pedido pendente com referência conhecida (J5 → J3).
 * Corre com a pasta backend/ como diretório de trabalho (as dependências são as da API).
 */
import { lerConfig } from '../../backend/src/config.js';
import { desligarBd, ligarBd } from '../../backend/src/bd.js';
import { Configuracoes } from '../../backend/src/modulos/configuracoes/modelo.js';
import { Curso } from '../../backend/src/modulos/cursos/modelo.js';
import { Pedido } from '../../backend/src/modulos/pedidos/modelo.js';
import { Utilizador } from '../../backend/src/modulos/utilizadores/modelo.js';
import { gerarHash } from '../../backend/src/modulos/utilizadores/palavrasPasse.js';
import { PALAVRA_PASSE_EXEMPLO } from '../../backend/src/modulos/manutencao/dadosExemplo.js';
import { CENARIOS, PROJETOS, emailAluno, referenciaEstudar } from './contas.js';

const config = lerConfig();
await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });

await Configuracoes.updateOne({}, { $set: { whatsapp: '+244900000000' } });

const hash = await gerarHash(PALAVRA_PASSE_EXEMPLO);
const curso = await Curso.findOne({ slug: 'imagem-pessoal-e-postura' }).lean();
let numero = 10;
for (const projeto of PROJETOS) {
  for (const cenario of CENARIOS) {
    numero += 1;
    const aluno = await Utilizador.create({
      nome: `Aluno ${cenario} ${projeto}`,
      email: emailAluno(cenario, projeto),
      telefone: `+2449230000${numero}`,
      hashPalavraPasse: hash,
      privacidadeAceiteEm: new Date(),
    });
    if (cenario === 'estudar') {
      await Pedido.create({
        referencia: referenciaEstudar(projeto),
        tipo: 'curso',
        alunoId: aluno._id,
        cursoId: curso._id,
        descricaoItem: curso.titulo,
        valorKz: curso.precoKz,
      });
    }
  }
}

process.stdout.write(`[e2e] ${PROJETOS.length * CENARIOS.length} alunos de teste criados.\n`);
await desligarBd();
