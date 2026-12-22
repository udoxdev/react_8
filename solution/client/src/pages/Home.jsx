// ✅ ГОТОВО
import { Link } from 'react-router'

export default function Home() {
  return (
    <section className="card hero">
      <h1>Вхід і захищені сторінки</h1>
      <p>Сторінки <b>🔒 Секрет</b> і <b>👤 Профіль</b> бачать лише ті, хто увійшов.</p>
      <p className="muted">Демо: <code>olena@creator.ua</code> / <code>Creator123</code></p>
      <div className="row">
        <Link className="btn" to="/login">Увійти</Link>
        <Link className="btn ghost" to="/register">Створити акаунт</Link>
      </div>
    </section>
  )
}
