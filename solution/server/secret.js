// ✅ ГОТОВО. Секретний ключ для підпису токенів.
// На справжньому сервері він лежить у змінній середовища і НІКОЛИ не потрапляє в git.
export const SECRET = process.env.JWT_SECRET || 'creator-dev-secret-change-me'
