// ✅ ГОТОВО (з уроку 7). Кожна функція повертає обʼєкт помилок: { поле: 'текст' }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegister({ name, email, password }) {
  const e = {}
  if (name.trim().length < 2) e.name = 'Імʼя — щонайменше 2 літери'
  if (!EMAIL.test(email.trim())) e.email = 'Схоже, email з помилкою'
  if (password.length < 8 || !/\d/.test(password)) e.password = 'Від 8 символів і хоча б одна цифра'
  return e
}

export function validateLogin({ email, password }) {
  const e = {}
  if (!EMAIL.test(email.trim())) e.email = 'Введіть email'
  if (!password) e.password = 'Введіть пароль'
  return e
}
