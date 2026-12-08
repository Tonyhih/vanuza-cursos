import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import Botao from '../src/componentes/base/Botao.vue';
import Campo from '../src/componentes/base/Campo.vue';
import Etiqueta from '../src/componentes/base/Etiqueta.vue';
import Dialogo from '../src/componentes/base/Dialogo.vue';
import EstadoErro from '../src/componentes/estados/EstadoErro.vue';
import { montar } from './montar.js';

describe('Botao', () => {
  it('é um <button type="button"> com a variante principal por omissão', () => {
    const wrapper = mount(Botao, { slots: { default: 'Guardar' } });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.classes()).toContain('botao--principal');
    expect(wrapper.text()).toBe('Guardar');
  });

  it('a carregar: fica desativado, com aria-busy e o texto de carregamento', () => {
    const wrapper = mount(Botao, {
      props: { aCarregar: true, textoACarregar: 'A guardar…' },
      slots: { default: 'Guardar' },
    });
    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.text()).toBe('A guardar…');
  });

  it('com "para" é um link do router', async () => {
    const { wrapper } = await montar(Botao, {
      props: { para: { name: 'termos' } },
      slots: { default: 'Termos' },
    });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('href')).toBe('/termos');
  });

  it('com "href" e nova janela usa rel="noopener noreferrer"', () => {
    const wrapper = mount(Botao, {
      props: { href: 'https://wa.me/244900000000', novaJanela: true, variante: 'whatsapp' },
      slots: { default: 'WhatsApp' },
    });
    expect(wrapper.attributes('target')).toBe('_blank');
    expect(wrapper.attributes('rel')).toBe('noopener noreferrer');
    expect(wrapper.classes()).toContain('botao--whatsapp');
  });
});

describe('Campo', () => {
  it('liga a etiqueta à entrada e atualiza o v-model', async () => {
    const wrapper = mount(Campo, {
      props: { rotulo: 'Nome', modelValue: '', 'onUpdate:modelValue': () => {} },
    });
    const entrada = wrapper.find('input');
    expect(wrapper.find('label').attributes('for')).toBe(entrada.attributes('id'));
    await entrada.setValue('Ana');
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['Ana']);
  });

  it('com erro: aria-invalid e aria-describedby apontam para a ajuda e o erro', () => {
    const wrapper = mount(Campo, {
      props: { rotulo: 'E-mail', tipo: 'email', ajuda: 'O seu e-mail', erro: 'E-mail inválido' },
    });
    const entrada = wrapper.find('input');
    expect(entrada.attributes('aria-invalid')).toBe('true');
    const ids = entrada.attributes('aria-describedby').split(' ');
    expect(ids).toHaveLength(2);
    expect(wrapper.find(`[id="${ids[1]}"]`).text()).toBe('E-mail inválido');
  });

  it('palavra-passe: o botão "Mostrar" alterna o tipo e aria-pressed', async () => {
    const wrapper = mount(Campo, { props: { rotulo: 'Palavra-passe', tipo: 'password' } });
    const botao = wrapper.find('button');
    expect(wrapper.find('input').attributes('type')).toBe('password');
    await botao.trigger('click');
    expect(wrapper.find('input').attributes('type')).toBe('text');
    expect(botao.attributes('aria-pressed')).toBe('true');
    expect(botao.text()).toBe('Esconder');
  });

  it('telefone: mostra o prefixo +244', () => {
    const wrapper = mount(Campo, { props: { rotulo: 'Telefone', tipo: 'tel' } });
    expect(wrapper.find('.campo__prefixo').text()).toBe('+244');
  });
});

describe('Etiqueta', () => {
  it('mostra o texto do estado e o tom', () => {
    const wrapper = mount(Etiqueta, { props: { estado: 'pendente' } });
    expect(wrapper.text()).toBe('Pendente');
    expect(wrapper.classes()).toContain('etiqueta--aviso');
    expect(wrapper.find('svg').exists()).toBe(true);
  });

  it('aceita texto personalizado', () => {
    const wrapper = mount(Etiqueta, { props: { estado: 'ultimas-vagas', texto: '3 vagas' } });
    expect(wrapper.text()).toBe('3 vagas');
  });
});

describe('Dialogo', () => {
  function montarDialogo(props = {}) {
    return mount(Dialogo, {
      props: { titulo: 'Rejeitar pedido?', textoConfirmar: 'Rejeitar', aberto: true, ...props },
      slots: { default: '<p>O aluno não terá acesso.</p>' },
      attachTo: document.body,
    });
  }

  it('abre com showModal e emite "confirmar"', async () => {
    const wrapper = montarDialogo();
    expect(wrapper.find('dialog').element.open).toBe(true);
    const confirmar = wrapper.findAll('button').find((b) => b.text() === 'Rejeitar');
    await confirmar.trigger('click');
    expect(wrapper.emitted('confirmar')).toHaveLength(1);
    wrapper.unmount();
  });

  it('"Cancelar" fecha o diálogo e emite "cancelar"', async () => {
    const wrapper = montarDialogo();
    const cancelar = wrapper.findAll('button').find((b) => b.text() === 'Cancelar');
    await cancelar.trigger('click');
    expect(wrapper.emitted('cancelar')).toHaveLength(1);
    expect(wrapper.emitted('update:aberto').at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('o título dá nome ao diálogo', async () => {
    const wrapper = montarDialogo();
    await nextTick();
    const dialogo = wrapper.find('dialog');
    const idTitulo = dialogo.attributes('aria-labelledby');
    expect(wrapper.find(`[id="${idTitulo}"]`).text()).toBe('Rejeitar pedido?');
    wrapper.unmount();
  });
});

describe('EstadoErro', () => {
  it('emite "tentar" e mostra o id do pedido', async () => {
    const wrapper = mount(EstadoErro, { props: { idPedido: 'req-123' } });
    expect(wrapper.attributes('role')).toBe('alert');
    expect(wrapper.text()).toContain('req-123');
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('tentar')).toHaveLength(1);
  });
});
