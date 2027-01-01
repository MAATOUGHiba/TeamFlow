import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET est manquant')
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1d' })
}

export async function register(req, res) {
  try {
    const { name, email, password } = req.body

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ message: 'Nom, email et mot de passe sont obligatoires' })
    }

    const normalizedEmail = email.toLowerCase().trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Format d’adresse email invalide' })
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' })
    }

    const existingUser = await User.findOne({ email: normalizedEmail })

    if (existingUser) {
      return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' })
    }

    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)
    const user = await User.create({ name, email: normalizedEmail, password: hashedPassword })

    return res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: createToken(user._id),
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' })
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Les informations du compte sont invalides' })
    }

    console.error('Erreur pendant l’inscription')
    return res.status(500).json({ message: 'Erreur interne du serveur' })
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe sont obligatoires' })
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password')

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' })
    }

    return res.status(200).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: createToken(user._id),
    })
  } catch {
    console.error('Erreur pendant la connexion')
    return res.status(500).json({ message: 'Erreur interne du serveur' })
  }
}

export function getCurrentUser(req, res) {
  return res.status(200).json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  })
}
