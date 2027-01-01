import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import connectDB from './config/db.js'
import historyRoutes from './routes/historyRoutes.js'
import authRoutes from './routes/authRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import projectRoutes from './routes/projectRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import taskRoutes from './routes/taskRoutes.js'
import userRoutes from './routes/userRoutes.js'

dotenv.config()

const app = express()
const port = process.env.PORT || 5000
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/users', userRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/reports', reportRoutes)

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1

  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'OK' : 'ERROR',
    database: databaseConnected ? 'connected' : 'disconnected'
  })
})

async function startServer() {
  try {
    await connectDB()

    app.listen(port, () => {
      console.log(`TeamFlow API écoute sur http://localhost:${port}`)
    })
  } catch {
    console.error('Démarrage impossible. Vérifie MONGODB_URI et les réglages de connexion Atlas.')
    process.exit(1)
  }
}

startServer()
