import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import connectDB from './config/db.js'

dotenv.config()

const app = express()
const port = process.env.PORT || 5000
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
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
