/** Certificados (API.md 5 e 6): os do aluno, o PDF e a verificação pública. */
import { pedido } from './cliente.js';

const TEMPO_PDF_MS = 30_000;

/** [{ codigo, tituloCurso, cargaHorariaMin, concluidoEm, revogado, curso: { slug } }] */
export async function listarMeusCertificados() {
  return (await pedido('/api/eu/certificados')).dados;
}

/** O PDF do certificado (com o token da sessão), como Blob. */
export async function obterPdfCertificado(codigo) {
  return pedido(`/api/eu/certificados/${encodeURIComponent(codigo)}/pdf`, {
    resposta: 'blob',
    tempoLimite: TEMPO_PDF_MS,
  });
}

/** { codigo, nomeAluno, tituloCurso, cargaHorariaMin, concluidoEm, revogado } */
export async function verificarCertificado(codigo) {
  return (await pedido(`/api/publico/certificados/${encodeURIComponent(codigo)}`)).dados;
}
