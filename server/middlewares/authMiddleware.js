import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export async function protect(req, res, next) {
  const authorization = req.headers.authorization

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentification requise' })
  }

  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'Configuration du serveur incomplète' })
    }

    const token = authorization.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id)

    if (!user) {
      return res.status(401).json({ message: 'Utilisateur introuvable' })
    }

    req.user = user
    return next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expirée, reconnectez-vous' })
    }

    return res.status(401).json({ message: 'Jeton invalide' })
  }
}

export function adminOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentification requise' })
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès réservé à un administrateur' })
  }

  return next()
}
