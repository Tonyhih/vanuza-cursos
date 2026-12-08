import { describe, expect, it } from 'vitest';
import {
  cursoVazio,
  deApi,
  gerarSlug,
  novaAula,
  novoModulo,
  paraApi,
  rotuloCampo,
  separadorDoCampo,
  validarCurso,
} from '../src/utilitarios/editorCurso.js';
import * as regras from '../src/utilitarios/validacaoAdmin.js';
import { formatarDuracao } from '../src/utilitarios/formatar.js';
import { CURSO_API } from './dados.js';

function cursoValido() {
  const curso = deApi(CURSO_API);
  return curso;
}

describe('deApi e paraApi', () => {
  it('ida e volta mantém os dados e os ids, com a versão', () => {
    const corpo = paraApi(deApi(CURSO_API));
    expect(corpo).toEqual({
      slug: 'etiqueta-a-mesa',
      titulo: 'Etiqueta à Mesa',
      resumo: CURSO_API.resumo,
      descricao: CURSO_API.descricao,
      aprendizagens: ['Usar os talheres'],
      precoKz: 25000,
      destaque: false,
      ordem: 0,
      modulos: [
        {
          id: 'm1',
          titulo: 'Começar',
          aulas: [
            {
              id: 'a1',
              titulo: 'Os talheres',
              idVideo: 'dQw4w9WgXcQ',
              duracaoMin: 12,
              gratuita: true,
            },
          ],
        },
      ],
      versao: 3,
    });
  });

  it('um curso novo não envia ids nem versão; links do YouTube viram IDs; números com espaços', () => {
    const curso = cursoVazio();
    Object.assign(curso, {
      titulo: ' Novo ',
      precoKz: '25 000',
      idVideoApresentacao: 'https://youtu.be/dQw4w9WgXcQ',
    });
    curso.modulos = [novoModulo()];
    Object.assign(curso.modulos[0].aulas[0], {
      titulo: 'Aula',
      idVideo: 'https://www.youtube.com/watch?v=aB3_-9xYz01',
      duracaoMin: '7',
    });
    const corpo = paraApi(curso);
    expect(corpo.versao).toBeUndefined();
    expect(corpo.modulos[0].id).toBeUndefined();
    expect(corpo.modulos[0].aulas[0]).toEqual({
      titulo: 'Aula',
      idVideo: 'aB3_-9xYz01',
      duracaoMin: 7,
      gratuita: false,
    });
    expect(corpo.precoKz).toBe(25000);
    expect(corpo.titulo).toBe('Novo');
    expect(corpo.idVideoApresentacao).toBe('dQw4w9WgXcQ');
    expect(corpo.aprendizagens).toEqual([]);
  });

  it('depois de guardar, as aulas mantêm a chave (continuam abertas)', () => {
    const antes = deApi(CURSO_API);
    const depois = deApi({ ...CURSO_API, versao: 4 }, antes);
    expect(depois.modulos[0].aulas[0].chave).toBe(antes.modulos[0].aulas[0].chave);
  });
});

describe('validarCurso', () => {
  it('um curso válido não tem erros', () => {
    expect(validarCurso(cursoValido())).toEqual({});
  });

  it('"O que vai aprender" é opcional: itens vazios não contam', () => {
    const curso = cursoValido();
    curso.aprendizagens = ['', '  '];
    expect(validarCurso(curso)).toEqual({});
  });

  it('erros com os caminhos da API', () => {
    const curso = cursoValido();
    curso.titulo = '';
    curso.precoKz = '0';
    curso.slug = 'Com Espaços';
    curso.modulos[0].aulas.push({ ...novaAula(), titulo: 'x', idVideo: 'https://vimeo.com/1' });
    const erros = validarCurso(curso);
    expect(Object.keys(erros).sort()).toEqual([
      'modulos.0.aulas.1.duracaoMin',
      'modulos.0.aulas.1.idVideo',
      'modulos.0.aulas.1.titulo',
      'precoKz',
      'slug',
      'titulo',
    ]);
  });

  it('rótulos e separadores dos erros', () => {
    expect(rotuloCampo('modulos.0.aulas.1.idVideo')).toBe('Módulo 1, aula 2: vídeo');
    expect(rotuloCampo('modulos.2.titulo')).toBe('Módulo 3: título');
    expect(rotuloCampo('aprendizagens.0')).toBe('O que vai aprender, item 1');
    expect(rotuloCampo('precoKz')).toBe('Preço');
    expect(separadorDoCampo('modulos.0.titulo')).toBe('aulas');
    expect(separadorDoCampo('resumo')).toBe('dados');
  });
});

describe('validações da administração', () => {
  it('mensagem do WhatsApp', () => {
    expect(regras.mensagemWhatsapp('Pedido {referencia} de {nome}')).toBe('');
    expect(regras.mensagemWhatsapp('Olá {nome}')).toMatch(/\{referencia\}/);
    expect(regras.mensagemWhatsapp('Pedido {referencia} {email}')).toMatch(/marcadores/);
  });

  it('redes sociais: só o domínio certo, com https', () => {
    const facebook = regras.urlRede('facebook.com');
    expect(facebook('https://www.facebook.com/vanuza')).toBe('');
    expect(facebook('https://m.facebook.com/vanuza')).toBe('');
    expect(facebook('')).toBe('');
    expect(facebook('https://facebook.com.mal.com/x')).not.toBe('');
    expect(facebook('http://facebook.com/x')).not.toBe('');
  });

  it('inteiros com espaços ou pontos', () => {
    expect(regras.paraInteiro('25 000')).toBe(25000);
    expect(regras.paraInteiro('25.000')).toBe(25000);
    expect(regras.paraInteiro('2,5')).toBeNull();
    expect(regras.inteiro({ min: 1, max: 10 })('11')).toMatch(/máximo/);
  });

  it('gerarSlug igual ao da API', () => {
    expect(gerarSlug('Etiqueta à Mesa (Nível 1)')).toBe('etiqueta-a-mesa-nivel-1');
  });

  it('formatarDuracao', () => {
    expect(formatarDuracao(45)).toBe('45 min');
    expect(formatarDuracao(125)).toBe('2 h 05 min');
    expect(formatarDuracao(120)).toBe('2 h');
    expect(formatarDuracao(0)).toBe('0 min');
  });
});
