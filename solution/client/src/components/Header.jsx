// ✅ ГОТОВО. Шапка: показує, хто увійшов.
import { NavLink } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export default function Header() {
  const { user, logout } = useAuth()
  return (
    <header className="header">
      <NavLink to="/" className="logo">creator<b>/auth</b></NavLink>
      <nav>
        <NavLink to="/secret">🔒 Секрет</NavLink>
        <NavLink to="/profile">👤 Профіль</NavLink>
        {user ? (
          <>
            <span className="hello">Привіт, {user.name.split(' ')[0]}!</span>
            <button className="btn ghost" onClick={logout}>Вийти</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Увійти</NavLink>
            <NavLink to="/register" className="btn">Реєстрація</NavLink>
          </>
        )}
      </nav>
    </header>
  )
}
