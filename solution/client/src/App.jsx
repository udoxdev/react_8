import { Routes, Route } from 'react-router'
import Header from './components/Header'
import ProtectedRoute from './auth/ProtectedRoute'
import Home from './pages/Home'
import Register from './pages/Register'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Secret from './pages/Secret'

export default function App() {
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/secret" element={<ProtectedRoute><Secret /></ProtectedRoute>} />
        </Routes>
      </main>
    </>
  )
}
