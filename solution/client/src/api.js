// ✅ ГОТОВО. Один помічник для всіх запитів до сервера.
// Якщо передати token — додасть заголовок Authorization: Bearer <token>.
export async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `Помилка ${res.status}`)
    err.status = res.status
    err.errors = data.errors || {}
    throw err
  }
  return data
}
