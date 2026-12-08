// npm run preparar-producao: corre no fim do build do Render, depois das migrações (T14.1).
// Sem variáveis não faz nada. Com ADMIN_NOME, ADMIN_EMAIL, ADMIN_TELEFONE e
// ADMIN_PALAVRA_PASSE cria a administradora se ainda não existir; com WHATSAPP_INICIAL
// grava o WhatsApp se ainda não houver nenhum. Apague as ADMIN_* no Render depois do deploy.
import { ZodError } from 'zod';
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { garantirAdministradora, garantirWhatsapp } from '../src/modulos/manutencao/arranque.js';
import { ErroApp } from '../src/utilitarios/erros.js';
import { descreverErroBd, registar } from '../src/utilitarios/registo.js';

const MENSAGENS = {
  administradora: {
    'sem-dados': 'administradora: sem ADMIN_EMAIL, nada a fazer',
    existente: 'administradora: já existe, não foi alterada (apague as variáveis ADMIN_*)',
    criada: 'administradora criada (apague as variáveis ADMIN_* no Render)',
  },
  whatsapp: {
    'sem-dados': 'WhatsApp: sem WHATSAPP_INICIAL, nada a fazer',
    existente: 'WhatsApp: já definido nas configurações, não foi alterado',
    definido: 'WhatsApp inicial gravado nas configurações',
  },
};

const config = lerConfig();
try {
  await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  registar('info', MENSAGENS.administradora[await garantirAdministradora(process.env)]);
  registar('info', MENSAGENS.whatsapp[await garantirWhatsapp(process.env)]);
} catch (erro) {
  if (erro instanceof ZodError) {
    // Só o caminho e a mensagem: nunca o valor (pode ser a palavra-passe).
    const problemas = erro.issues.map((p) => `${p.path.join('.') || 'valor'}: ${p.message}`);
    registar('erro', 'preparação da produção: dados inválidos', { problemas });
  } else if (erro instanceof ErroApp) {
    registar('erro', `preparação da produção: ${erro.message}`);
  } else {
    registar('erro', 'preparação da produção falhou', descreverErroBd(erro));
  }
  process.exitCode = 1;
} finally {
  await desligarBd();
}
