// ✅ ГОТОВО (з уроку 7). POST /api/register — реєстрація.
import bcrypt from 'bcryptjs'
import { readUsers, writeUsers, publicUser } from './users.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function register(req, res) {
  const name = String(req.body?.name ?? '').trim()
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')

  const errors = {}
  if (name.length < 2) errors.name = 'Імʼя — щонайменше 2 літери'
  if (!EMAIL.test(email)) errors.email = 'Схоже, email з помилкою'
  if (password.length < 8 || !/\d/.test(password)) errors.password = 'Пароль — від 8 символів і хоча б одна цифра'
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Перевірте поля', errors })

  const users = readUsers()
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'Такий email уже зареєстровано', errors: { email: 'Такий email уже зареєстровано' } })
  }

  const user = {
    id: Date.now().toString(36),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10), // зберігаємо НЕ пароль, а хеш
    createdAt: new Date().toISOString()
  }
  writeUsers([...users, user])
  res.status(201).json(publicUser(user))
}
