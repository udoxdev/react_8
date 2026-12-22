// ✏️ ПРАКТИКА 3. Хто увійшов — спільно для всього застосунку.
import { createContext, useContext, useEffect, useState } from 'react'
import { request } from '../api'

const AuthContext = createContext(null)
const KEY = 'creator-token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(KEY)) // токен переживає F5
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(token)) // чекаємо відповідь /api/me

  // ✅ ГОТОВО: є токен → питаємо сервер «хто я?»
  useEffect(() => {
    if (!token) return
    let ignore = false
    request('/api/me', { token })
      .then((me) => !ignore && setUser(me))
      .catch(() => !ignore && logout()) // токен прострочений → виходимо
      .finally(() => !ignore && setChecking(false))
    return () => {
      ignore = true
    }
  }, [token])

  async function login(email, password) {
    const data = await request('/api/login', { method: 'POST', body: { email, password } })
    localStorage.setItem(KEY, data.token) // 1. запамʼятати токен
    setUser(data.user) // 2. хто увійшов
    setToken(data.token) // 3. токен у стан
  }

  function logout() {
    localStorage.removeItem(KEY)
    setToken(null)
    setUser(null)
    setChecking(false)
  }

  return <AuthContext value={{ user, token, checking, login, logout }}>{children}</AuthContext>
}

export function useAuth() {
  return useContext(AuthContext)
}
