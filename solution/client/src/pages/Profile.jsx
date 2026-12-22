// ✏️ ПРАКТИКА 4. Профіль — лише для тих, хто увійшов.
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function exit() {
    logout()
    navigate('/login')
  }

  return (
    <section className="card narrow">
      <div className="avatar">{user.name[0]}</div>
      <h1>{user.name}</h1>
      <p className="muted">{user.email}</p>
      <p>З нами з {new Date(user.createdAt).toLocaleDateString('uk-UA')}</p>
      <button className="btn ghost" onClick={exit}>Вийти</button>
    </section>
  )
}
