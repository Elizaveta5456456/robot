import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import authRoutes from './routes/auth.js'
import accountsRoutes from './routes/accounts.js'
import notificationsRoutes from './routes/notifications.js'
import { pollGmail } from './services/gmail.js'
import { pollBitrix } from './services/bitrix.js'

const app = express()

app.use(cors({ origin: config.frontendUrl, credentials: true }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/accounts', accountsRoutes)
app.use('/api/notifications', notificationsRoutes)

function startPolling() {
  const poll = async () => {
    await pollGmail()
    await pollBitrix()
  }
  poll()
  setInterval(poll, config.pollIntervalMs)
}

app.listen(config.port, () => {
  console.log(`🚗 Robot Car API: http://localhost:${config.port}`)
  console.log(`   Frontend: ${config.frontendUrl}`)
  startPolling()
})
