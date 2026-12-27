import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import connectDB from '../config/db.js'
import User from '../models/User.js'

dotenv.config()

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Les variables ADMIN_NAME, ADMIN_EMAIL et ADMIN_PASSWORD sont requises')
  }

  await connectDB()

  const email = ADMIN_EMAIL.toLowerCase().trim()
  const existingUser = await User.findOne({ email })

  if (existingUser) {
    throw new Error('Un compte utilise déjà cette adresse email')
  }

  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt)

  await User.create({
    name: ADMIN_NAME,
    email,
    password: hashedPassword,
    role: 'admin',
  })

  console.log('Compte administrateur créé')
  process.exit(0)
}

seedAdmin().catch(() => {
  console.error('Création admin impossible. Vérifie les variables locales et la connexion MongoDB.')
  process.exit(1)
})
