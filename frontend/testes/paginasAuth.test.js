import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { erroApi, montarApp, respostaApi, simularApi } from './montar.js';

const ALUNA = {
  id: '1',
  nome: 'Maria João',
  email: 'maria@exemplo.ao',
  telefone: '+244923456789',
  papel: 'aluno',
};

async function preencher(wrapper, campos) {
  for (const [nome, valor] of Object.entries(campos)) {
    await wrapper.find(`#campo-${nome}`).setValue(valor);
  }
}

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('/entrar', () => {
  it('valida antes de enviar e mostra o resumo de erros', async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal('fetch', fetchFalso);
    const { wrapper } = await montarApp('/entrar', { attachTo: document.body });
    await esperar(() => wrapper.find('form').exists());

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(fetchFalso).not.toHaveBeenCalled();
    expect(wrapper.find('[role="alert"]').text()).toContain('Indique o seu e-mail.');
    expect(wrapper.find('#campo-email').attributes('aria-invalid')).toBe('true');
    wrapper.unmount();
  });

  it('mostra o erro da API sem apagar o que foi escrito', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          erroApi(401, 'CREDENCIAIS_INVALIDAS', 'O e-mail ou a palavra-passe não estão corretos.'),
        ),
    );
    const { wrapper } = await montarApp('/entrar');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, { email: ALUNA.email, palavraPasse: 'errada123' });

    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('não estão corretos'));

    expect(wrapper.find('#campo-email').element.value).toBe(ALUNA.email);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });

  it('depois de entrar, volta à página de onde veio', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respostaApi(200, { dados: { token: 't', utilizador: ALUNA } })),
    );
    const { wrapper, router } = await montarApp('/entrar?regresso=/conta/perfil');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, { email: ALUNA.email, palavraPasse: 'certa1234' });

    await wrapper.find('form').trigger('submit');
    await esperar(() => router.currentRoute.value.name === 'conta-perfil');
    expect(localStorage.getItem(CHAVE_SESSAO)).toContain('"token":"t"');
  });

  it('ignora um regresso para outro site', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respostaApi(200, { dados: { token: 't', utilizador: ALUNA } })),
    );
    const { wrapper, router } = await montarApp('/entrar?regresso=//mal.com');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, { email: ALUNA.email, palavraPasse: 'certa1234' });

    await wrapper.find('form').trigger('submit');
    await esperar(() => router.currentRoute.value.name === 'conta-cursos');
  });

  it('avisa quando a sessão terminou', async () => {
    const { wrapper } = await montarApp('/entrar?motivo=sessao-expirada');
    await esperar(() => wrapper.find('form').exists());
    expect(wrapper.text()).toContain('A sua sessão terminou.');
  });
});

describe('/registar', () => {
  it('envia o telefone normalizado e entra na conta', async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValue(respostaApi(201, { dados: { token: 't', utilizador: ALUNA } }));
    vi.stubGlobal('fetch', fetchFalso);
    const { wrapper, router } = await montarApp('/registar');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, {
      nome: ' Maria João ',
      email: ALUNA.email,
      telefone: '923 456 789',
      palavraPasse: 'Flores-2026',
      aceitaPrivacidade: true,
    });

    await wrapper.find('form').trigger('submit');
    await esperar(() => router.currentRoute.value.name === 'conta-cursos');

    expect(JSON.parse(fetchFalso.mock.calls[0][1].body)).toEqual({
      nome: 'Maria João',
      email: ALUNA.email,
      telefone: '+244923456789',
      palavraPasse: 'Flores-2026',
      aceitaPrivacidade: true,
    });
  });

  it('sem aceitar a privacidade, não envia', async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal('fetch', fetchFalso);
    const { wrapper } = await montarApp('/registar');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, {
      nome: 'Maria',
      email: ALUNA.email,
      telefone: '923456789',
      palavraPasse: 'Flores-2026',
    });

    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(fetchFalso).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Tem de aceitar a política de privacidade.');
  });

  it('mostra os erros de validação da API junto de cada campo', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          erroApi(400, 'VALIDACAO', 'Verifique os dados.', [
            { campo: 'palavraPasse', mensagem: 'Esta palavra-passe é demasiado comum.' },
          ]),
        ),
    );
    const { wrapper } = await montarApp('/registar');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, {
      nome: 'Maria',
      email: ALUNA.email,
      telefone: '923456789',
      palavraPasse: 'password1',
      aceitaPrivacidade: true,
    });

    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('demasiado comum'));
    expect(wrapper.find('#campo-palavraPasse').attributes('aria-invalid')).toBe('true');
  });

  it('e-mail já registado: erro no campo e ligação para entrar', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(erroApi(409, 'EMAIL_JA_REGISTADO', 'Já existe.')),
    );
    const { wrapper } = await montarApp('/registar');
    await esperar(() => wrapper.find('form').exists());
    await preencher(wrapper, {
      nome: 'Maria',
      email: ALUNA.email,
      telefone: '923456789',
      palavraPasse: 'Flores-2026',
      aceitaPrivacidade: true,
    });

    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('Já existe uma conta com este e-mail.'));
    expect(wrapper.find('a[href="/entrar"]').exists()).toBe(true);
  });
});

describe('/redefinir', () => {
  it('sem token válido, mostra o estado de link inválido', async () => {
    const { wrapper } = await montarApp('/redefinir?token=curto');
    await esperar(() => wrapper.find('h1').exists());
    expect(wrapper.find('h1').text()).toBe('Este link já não é válido');
  });
});

describe('área da conta', () => {
  it('sem sessão, /conta/perfil leva para /entrar com o regresso', async () => {
    const { router } = await montarApp('/conta/perfil');
    expect(router.currentRoute.value.name).toBe('entrar');
    expect(router.currentRoute.value.query.regresso).toBe('/conta/perfil');
  });

  it('com sessão, mostra a saudação e o estado vazio', async () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ALUNA }));
    vi.stubGlobal(
      'fetch',
      simularApi([
        ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: ALUNA })],
        ['GET', /^\/api\/eu\/cursos$/, respostaApi(200, { dados: [] })],
      ]),
    );
    const { wrapper } = await montarApp('/conta/cursos');
    await esperar(() => wrapper.text().includes('Ainda não tem cursos'));
    expect(wrapper.find('h1').text()).toBe('Olá, Maria');
  });

  it('uma aluna não entra na administração', async () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ALUNA }));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaApi(200, { dados: ALUNA })));
    const { router } = await montarApp('/admin');
    expect(router.currentRoute.value.name).toBe('conta-cursos');
  });

  it('o perfil mostra o telefone sem indicativo e muda a palavra-passe', async () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ALUNA }));
    const fetchFalso = vi
      .fn()
      .mockResolvedValueOnce(respostaApi(200, { dados: ALUNA }))
      .mockResolvedValueOnce(erroApi(401, 'CREDENCIAIS_INVALIDAS', 'Errada.'))
      .mockResolvedValueOnce(respostaApi(200, { dados: { token: 'token.novo' } }));
    vi.stubGlobal('fetch', fetchFalso);
    const { wrapper, router } = await montarApp('/conta/perfil');
    await esperar(() => wrapper.find('#campo-telefone').exists());
    expect(wrapper.find('#campo-telefone').element.value).toBe('923 456 789');

    const formulario = wrapper.findAll('form')[1];
    await preencher(wrapper, { palavraPasseAtual: 'errada123', novaPalavraPasse: 'Nova-2026!' });
    await formulario.trigger('submit');
    await esperar(() => wrapper.text().includes('A palavra-passe atual não está correta.'));
    // Uma palavra-passe errada não termina a sessão.
    expect(router.currentRoute.value.name).toBe('conta-perfil');

    await preencher(wrapper, { palavraPasseAtual: 'certa1234' });
    await formulario.trigger('submit');
    await esperar(() => localStorage.getItem(CHAVE_SESSAO).includes('token.novo'));
    // Corpo igual ao do API.md 6.
    const [url, opcoes] = fetchFalso.mock.calls[2];
    expect(url).toMatch(/\/api\/eu\/palavra-passe$/);
    expect(JSON.parse(opcoes.body)).toEqual({
      palavraPasseAtual: 'certa1234',
      novaPalavraPasse: 'Nova-2026!',
    });
    expect(wrapper.find('#campo-palavraPasseAtual').element.value).toBe('');
  });
});
