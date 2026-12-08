/** Portas do ambiente E2E (diferentes das de desenvolvimento: 3000 e 5173). */
export const PORTA_API = Number(process.env.E2E_PORTA_API ?? 3100);
export const PORTA_SITE = Number(process.env.E2E_PORTA_SITE ?? 4300);
export const URL_API = `http://127.0.0.1:${PORTA_API}`;
export const URL_SITE = `http://127.0.0.1:${PORTA_SITE}`;
