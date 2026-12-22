// ✅ ГОТОВО. Сервер уроку 8: реєстрація, вхід і захищений /api/me.
// Запуск: npm install → npm run dev → http://localhost:3001/api/docs
import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { spec } from './swagger.js'
import { register } from './register.js'
import { login } from './login.js'
import { auth, me } from './auth.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(express.json())
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { swaggerOptions: { persistAuthorization: true } }))

app.post('/api/register', register)
app.post('/api/login', login)
app.get('/api/me', auth, me) // спершу охоронець auth, потім me

app.get('/', (req, res) => res.redirect('/api/docs'))

app.listen(PORT, () => {
  console.log(`✅ Сервер: http://localhost:${PORT}`)
  console.log(`📘 Swagger: http://localhost:${PORT}/api/docs`)
})
