# Testes ponta a ponta

Testes Playwright das jornadas críticas (T13.1 do `IMPLEMENTATION_PLAN.md`), em telemóvel (360 px) e desktop:

| Ficheiro | Jornada |
|----------|---------|
| `testes/compra.spec.js` | J1 + J2: landing → curso → "Inscrever-me" → criar conta → pedido com a mensagem do WhatsApp |
| `testes/pagamento-estudo.spec.js` | J5 → J3: a administradora procura o pedido pela referência e confirma; o aluno começa o curso e marca uma aula |
| `testes/workshop.spec.js` | J6: sessão para crianças, entrar, participante e idade, pedido com a mensagem do WhatsApp |
| `testes/certificado.spec.js` | J7: descarregar o PDF do certificado e verificá-lo na página pública |
| `testes/resiliencia.spec.js` | Landing com a API em baixo (catalogo.json) e sessão terminada noutro dispositivo |
| `testes/acessibilidade.spec.js` | T13.2: axe (WCAG 2.2 AA) em todas as páginas públicas, do aluno e da administração; só com o teclado; 320 px de largura (zoom a 400 %) |

## Correr

```bash
npm ci --prefix backend && npm ci --prefix frontend
cd e2e
npm ci
npx playwright install --with-deps chromium   # só da primeira vez
npm test
```

O Playwright arranca o ambiente (`ambiente/arrancar.js`): MongoDB em memória, migrações, `npm run dados-exemplo`, os dados dos testes (`ambiente/dados.js`), a API na porta 3100 e a build do site com `vite preview` na porta 4300. Nada toca numa base real. As portas mudam com `E2E_PORTA_API` e `E2E_PORTA_SITE`.

Cada cenário tem um aluno próprio por projeto (telemóvel e desktop), para os testes não se cruzarem. Em caso de falha, o CI guarda o relatório (`playwright-report`) como artefacto.
