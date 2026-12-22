// ✏️ ПРАКТИКА 2. «Охоронець» auth і захищений GET /api/me.
import jwt from 'jsonwebtoken'
import { readUsers, publicUser } from './users.js'
import { SECRET } from './secret.js'

// Охоронець (middleware): пропускає далі лише з дійсним токеном
export function auth(req, res, next) {
  const header = req.headers.authorization || '' // "Bearer eyJhbGciOi..."
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Потрібно увійти' })

  try {
    const data = jwt.verify(token, SECRET) // { id, iat, exp } або помилка
    req.userId = data.id
    next() // ✅ пропускаємо до обробника
  } catch {
    res.status(401).json({ error: 'Токен недійсний або прострочений' })
  }
}

// GET /api/me — хто я? Працює лише після охоронця
export function me(req, res) {
  const user = readUsers().find((u) => u.id === req.userId)
  if (!user) return res.status(401).json({ error: 'Користувача не знайдено' })
  res.json(publicUser(user)) // без passwordHash!
}
