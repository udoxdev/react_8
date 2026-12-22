// ✅ ГОТОВО. Робота з файлом data/users.json — наша маленька «база даних».
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('./data/users.json', import.meta.url)

export function readUsers() {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'))
  } catch {
    return []
  }
}

export function writeUsers(users) {
  writeFileSync(FILE, JSON.stringify(users, null, 2))
}

// Користувач БЕЗ хешу пароля — тільки це можна віддавати клієнту
export function publicUser({ passwordHash, ...rest }) {
  return rest
}
