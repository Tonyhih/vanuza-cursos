/**
 * PDF do certificado (T10.2): A4 horizontal, fontes da marca (Cormorant Garamond e Poppins,
 * licença OFL, em recursos/fontes), cores do DESIGN.md e dados de configuracoes.certificado.
 * Inclui o código e o endereço de verificação pública.
 */
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const FONTES = {
  titulo: fileURLToPath(
    new URL('../recursos/fontes/CormorantGaramond-SemiBold.ttf', import.meta.url),
  ),
  texto: fileURLToPath(new URL('../recursos/fontes/Poppins-Regular.ttf', import.meta.url)),
  forte: fileURLToPath(new URL('../recursos/fontes/Poppins-SemiBold.ttf', import.meta.url)),
};

const CORES = {
  fundo: '#fbf8f2',
  ouro: '#b8892e',
  ouroEscuro: '#7e5a12',
  ouroProfundo: '#5a400c',
  tinta: '#1f1a14',
  tintaMedia: '#4a4237',
  tintaClara: '#6e6457',
};

const formatoData = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Africa/Luanda',
});

/** 20 de março de 2027 (hora de Luanda). */
export const dataPorExtenso = (data) => formatoData.format(new Date(data));

/** 90 → "1 hora e 30 minutos"; 360 → "6 horas"; 45 → "45 minutos". */
export function cargaHoraria(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  const partes = [];
  if (horas) partes.push(horas === 1 ? '1 hora' : `${horas} horas`);
  if (resto || !horas) partes.push(resto === 1 ? '1 minuto' : `${resto} minutos`);
  return partes.join(' e ');
}

/**
 * Escreve uma linha centrada, reduzindo o tamanho da letra até caber na largura.
 * @param {PDFKit.PDFDocument} doc
 */
function linhaCentrada(doc, texto, { y, fonte, tamanho, cor, largura, minimo = 12, espaco = 0 }) {
  let corpo = tamanho;
  doc.font(fonte);
  while (
    corpo > minimo &&
    doc.fontSize(corpo).widthOfString(texto, { characterSpacing: espaco }) > largura
  ) {
    corpo -= 1;
  }
  const x = (doc.page.width - largura) / 2;
  doc.fillColor(cor).fontSize(corpo).text(texto, x, y, {
    width: largura,
    align: 'center',
    characterSpacing: espaco,
    lineBreak: false,
  });
  return corpo;
}

/**
 * Gera o PDF de um certificado.
 * @param {{ codigo: string, nomeAluno: string, tituloCurso: string, cargaHorariaMin: number, concluidoEm: Date }} certificado
 * @param {{ nomeFormadora?: string, cargo?: string, texto?: string }} modelo configuracoes.certificado
 * @param {string} urlVerificacao endereço público da verificação deste código
 * @returns {Promise<Buffer>}
 */
export function gerarPdfCertificado(certificado, modelo, urlVerificacao) {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `Certificado ${certificado.codigo}`,
      Author: 'Vanuza Cursos',
      Subject: `${certificado.nomeAluno} — ${certificado.tituloCurso}`,
      Keywords: `certificado, ${certificado.codigo}`,
    },
  });
  const pedacos = [];
  doc.on('data', (pedaco) => pedacos.push(pedaco));
  const pronto = new Promise((resolver, rejeitar) => {
    doc.on('end', () => resolver(Buffer.concat(pedacos)));
    doc.on('error', rejeitar);
  });

  doc.registerFont('titulo', FONTES.titulo);
  doc.registerFont('texto', FONTES.texto);
  doc.registerFont('forte', FONTES.forte);

  const { width: L, height: A } = doc.page;
  const centro = L / 2;

  // Fundo creme e moldura dupla dourada.
  doc.rect(0, 0, L, A).fill(CORES.fundo);
  doc
    .lineWidth(2)
    .strokeColor(CORES.ouro)
    .rect(24, 24, L - 48, A - 48)
    .stroke();
  doc
    .lineWidth(0.75)
    .strokeColor(CORES.ouro)
    .rect(32, 32, L - 64, A - 64)
    .stroke();
  for (const [x, y] of [
    [32, 32],
    [L - 32, 32],
    [32, A - 32],
    [L - 32, A - 32],
  ]) {
    doc.save().translate(x, y).rotate(45).rect(-4, -4, 8, 8).fill(CORES.ouro).restore();
  }

  // Marca.
  linhaCentrada(doc, 'VANUZA', {
    y: 58,
    fonte: 'titulo',
    tamanho: 24,
    cor: CORES.tinta,
    largura: 300,
    espaco: 5,
  });
  linhaCentrada(doc, 'CURSOS', {
    y: 88,
    fonte: 'forte',
    tamanho: 8,
    cor: CORES.ouroEscuro,
    largura: 300,
    espaco: 6,
  });

  // Título.
  linhaCentrada(doc, 'CERTIFICADO', {
    y: 122,
    fonte: 'titulo',
    tamanho: 48,
    cor: CORES.ouroProfundo,
    largura: 600,
    espaco: 4,
  });
  linhaCentrada(doc, 'DE CONCLUSÃO', {
    y: 182,
    fonte: 'forte',
    tamanho: 10,
    cor: CORES.ouroEscuro,
    largura: 400,
    espaco: 5,
  });
  doc
    .lineWidth(1)
    .strokeColor(CORES.ouro)
    .moveTo(centro - 30, 206)
    .lineTo(centro + 30, 206)
    .stroke();

  // Quem e o quê.
  linhaCentrada(doc, 'Certifica-se que', {
    y: 226,
    fonte: 'texto',
    tamanho: 12,
    cor: CORES.tintaMedia,
    largura: 600,
  });
  linhaCentrada(doc, certificado.nomeAluno, {
    y: 246,
    fonte: 'titulo',
    tamanho: 38,
    cor: CORES.tinta,
    largura: 640,
    minimo: 20,
  });
  doc
    .lineWidth(0.75)
    .strokeColor(CORES.ouro)
    .moveTo(centro - 200, 296)
    .lineTo(centro + 200, 296)
    .stroke();

  const texto = (modelo?.texto || 'concluiu com aproveitamento o curso').trim();
  linhaCentrada(doc, texto, {
    y: 312,
    fonte: 'texto',
    tamanho: 12,
    cor: CORES.tintaMedia,
    largura: 640,
    minimo: 8,
  });
  linhaCentrada(doc, certificado.tituloCurso, {
    y: 334,
    fonte: 'titulo',
    tamanho: 26,
    cor: CORES.ouroProfundo,
    largura: 640,
    minimo: 14,
  });
  linhaCentrada(
    doc,
    `com a carga horária de ${cargaHoraria(certificado.cargaHorariaMin)}, concluído em ${dataPorExtenso(certificado.concluidoEm)}.`,
    { y: 374, fonte: 'texto', tamanho: 12, cor: CORES.tintaMedia, largura: 640, minimo: 8 },
  );

  // Assinatura (esquerda).
  const nomeFormadora = (modelo?.nomeFormadora || 'Vanuza Cursos').trim();
  const cargo = (modelo?.cargo || '').trim();
  const xAssinatura = 110;
  const larguraAssinatura = 240;
  doc
    .lineWidth(0.75)
    .strokeColor(CORES.tintaClara)
    .moveTo(xAssinatura, 476)
    .lineTo(xAssinatura + larguraAssinatura, 476)
    .stroke();
  doc
    .font('forte')
    .fontSize(11)
    .fillColor(CORES.tinta)
    .text(nomeFormadora, xAssinatura, 484, { width: larguraAssinatura, align: 'center' });
  if (cargo) {
    doc
      .font('texto')
      .fontSize(9)
      .fillColor(CORES.tintaClara)
      .text(cargo, xAssinatura, 500, { width: larguraAssinatura, align: 'center' });
  }

  // Código e verificação (direita).
  const larguraCodigo = 340;
  const xCodigo = L - 110 - larguraCodigo;
  doc
    .font('texto')
    .fontSize(8)
    .fillColor(CORES.tintaClara)
    .text('CÓDIGO DO CERTIFICADO', xCodigo, 456, {
      width: larguraCodigo,
      align: 'right',
      characterSpacing: 1.5,
    });
  doc.font('forte').fontSize(14).fillColor(CORES.tinta).text(certificado.codigo, xCodigo, 470, {
    width: larguraCodigo,
    align: 'right',
    characterSpacing: 1,
  });
  doc
    .font('texto')
    .fontSize(8)
    .fillColor(CORES.tintaClara)
    .text('Verifique a autenticidade em', xCodigo, 492, { width: larguraCodigo, align: 'right' });
  let corpoUrl = 8;
  doc.font('texto');
  while (corpoUrl > 5 && doc.fontSize(corpoUrl).widthOfString(urlVerificacao) > larguraCodigo) {
    corpoUrl -= 0.5;
  }
  doc.fillColor(CORES.ouroEscuro).text(urlVerificacao, xCodigo, 504, {
    width: larguraCodigo,
    align: 'right',
    link: urlVerificacao,
    lineBreak: false,
  });

  doc.end();
  return pronto;
}
