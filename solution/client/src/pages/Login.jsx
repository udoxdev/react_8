// ✏️ ПРАКТИКА 3. Форма входу.
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Field from '../components/Field'
import { validateLogin } from '../validate'
import { useAuth } from '../auth/AuthContext'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [touched, setTouched] = useState({})
  const [serverError, setServerError] = useState('')
  const [sending, setSending] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const errors = validateLogin(form)
  const show = (name) => touched[name] && errors[name]

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setServerError('')
  }
  function blur(e) {
    setTouched({ ...touched, [e.target.name]: true })
  }

  async function submit(e) {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (Object.keys(errors).length) return
    setSending(true)
    try {
      await login(form.email, form.password)
      navigate(location.state?.from || '/profile', { replace: true }) // туди, куди хотіли
    } catch (err) {
      setServerError(err.message) // «Невірний email або пароль»
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Вхід</h1>
      {location.state?.from && <p className="note">🔒 Щоб відкрити цю сторінку, увійдіть</p>}
      <Field label="Email" name="email" type="email" value={form.email} onChange={change} onBlur={blur} error={show('email')} />
      <Field label="Пароль" name="password" type="password" value={form.password} onChange={change} onBlur={blur} error={show('password')} />
      {serverError && <p className="server-error">{serverError}</p>}
      <button className="btn" disabled={sending}>{sending ? 'Входимо…' : 'Увійти'}</button>
      <p className="muted">Немає акаунта? <Link to="/register">Зареєструватися</Link></p>
    </form>
  )
}
