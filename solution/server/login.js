// ✏️ ПРАКТИКА 1. POST /api/login — вхід: перевірити пароль і видати токен.
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { readUsers, publicUser } from './users.js'
import { SECRET } from './secret.js'

export async function login(req, res) {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')

  // 1. шукаємо користувача за email
  const user = readUsers().find((u) => u.email === email)

  // 2. порівнюємо пароль з хешем (bcrypt сам «перехешує» і порівняє)
  const ok = user && (await bcrypt.compare(password, user.passwordHash))
  if (!ok) {
    // однакова відповідь для «немає email» і «не той пароль» — так безпечніше
    return res.status(401).json({ error: 'Невірний email або пароль' })
  }

  // 3. видаємо токен: всередині лише id, діє 1 годину
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '1h' })
  res.json({ token, user: publicUser(user) })
}
