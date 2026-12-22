// ✅ ГОТОВО. Опис API для Swagger: http://localhost:3001/api/docs
const user = {
  type: 'object',
  properties: {
    id: { type: 'string', example: 'olena' },
    name: { type: 'string', example: 'Олена Коваль' },
    email: { type: 'string', example: 'olena@creator.ua' },
    createdAt: { type: 'string', example: '2026-12-01T10:00:00.000Z' }
  }
}
const error = { type: 'object', properties: { error: { type: 'string' } } }
const json = (schema) => ({ 'application/json': { schema } })

export const spec = {
  openapi: '3.0.3',
  info: { title: 'Creator · Урок 8 — Вхід', version: '1.0.0', description: 'Демо-користувач: **olena@creator.ua** / **Creator123**' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/register': {
      post: {
        summary: 'Реєстрація',
        requestBody: { content: json({ type: 'object', properties: { name: { type: 'string', example: 'Іван Петренко' }, email: { type: 'string', example: 'ivan@creator.ua' }, password: { type: 'string', example: 'Secret123' } } }) },
        responses: { 201: { description: 'Створено', content: json(user) }, 400: { description: 'Помилки в полях', content: json(error) }, 409: { description: 'Email уже зайнятий', content: json(error) } }
      }
    },
    '/api/login': {
      post: {
        summary: 'Вхід — повертає токен',
        requestBody: { content: json({ type: 'object', properties: { email: { type: 'string', example: 'olena@creator.ua' }, password: { type: 'string', example: 'Creator123' } } }) },
        responses: { 200: { description: 'Успіх', content: json({ type: 'object', properties: { token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' }, user } }) }, 401: { description: 'Невірний email або пароль', content: json(error) } }
      }
    },
    '/api/me': {
      get: {
        summary: 'Хто я? (потрібен токен)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Дані користувача', content: json(user) }, 401: { description: 'Без токена або токен недійсний', content: json(error) } }
      }
    }
  }
}
