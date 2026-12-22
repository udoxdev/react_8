// ✅ ГОТОВО (з уроку 7). Реєстрація.
import { useState } from 'react'
import { Link } from 'react-router'
import Field from '../components/Field'
import { validateRegister } from '../validate'
import { request } from '../api'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [touched, setTouched] = useState({})
  const [serverErrors, setServerErrors] = useState({})
  const [done, setDone] = useState(null)
  const [sending, setSending] = useState(false)

  const errors = { ...validateRegister(form), ...serverErrors }
  const show = (name) => touched[name] && errors[name]

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setServerErrors({})
  }
  function blur(e) {
    setTouched({ ...touched, [e.target.name]: true })
  }

  async function submit(e) {
    e.preventDefault()
    setTouched({ name: true, email: true, password: true })
    if (Object.keys(validateRegister(form)).length) return
    setSending(true)
    try {
      setDone(await request('/api/register', { method: 'POST', body: form }))
    } catch (err) {
      setServerErrors(err.errors)
    } finally {
      setSending(false)
    }
  }

  if (done) {
    return (
      <section className="card narrow">
        <h1>Вітаємо, {done.name}! 🎉</h1>
        <p>Акаунт створено. Тепер можна увійти.</p>
        <Link className="btn" to="/login">Увійти →</Link>
      </section>
    )
  }

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Реєстрація</h1>
      <Field label="Імʼя" name="name" value={form.name} onChange={change} onBlur={blur} error={show('name')} />
      <Field label="Email" name="email" type="email" value={form.email} onChange={change} onBlur={blur} error={show('email')} />
      <Field label="Пароль" name="password" type="password" value={form.password} onChange={change} onBlur={blur} error={show('password')} />
      <button className="btn" disabled={sending}>{sending ? 'Надсилаємо…' : 'Зареєструватися'}</button>
      <p className="muted">Вже є акаунт? <Link to="/login">Увійти</Link></p>
    </form>
  )
}
