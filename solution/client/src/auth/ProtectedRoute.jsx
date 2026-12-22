// ✏️ ПРАКТИКА 4. Пускає на сторінку лише тих, хто увійшов.
import { Navigate, useLocation } from 'react-router'
import { useAuth } from './AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, checking } = useAuth()
  const location = useLocation()

  if (checking) return <p className="muted">Перевіряємо вхід…</p>
  if (!user) {
    // запамʼятовуємо, куди хотіли, і ведемо на вхід
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}
