import Profile from '../models/Profile.js'
import Project from '../models/Project.js'
import Report from '../models/Report.js'
import Task from '../models/Task.js'
import User from '../models/User.js'
import { handleControllerError } from '../utils/handleControllerError.js'

export async function getUsers(req, res) {
  try {
    const users = await User.find().select('-password').sort({ name: 1 })
    return res.status(200).json(users)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function getUser(req, res) {
  try {
    const user = await User.findById(req.params.id).select('-password')
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })
    return res.status(200).json(user)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateUser(req, res) {
  try {
    const updates = {}
    for (const field of ['name', 'email', 'role']) {
      if (req.body[field] !== undefined) updates[field] = req.body[field]
    }

    if (updates.email) updates.email = updates.email.toLowerCase().trim()
    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-password')

    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })
    return res.status(200).json(user)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function deleteUser(req, res) {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

    const hasReports = await Report.exists({ author: user._id })
    if (hasReports) {
      return res.status(409).json({ message: 'Impossible de supprimer un utilisateur qui possède des rapports' })
    }

    await Project.updateMany({ members: user._id }, { $pull: { members: user._id } })
    await Task.deleteMany({ assignedTo: user._id })
    await Profile.deleteOne({ user: user._id })
    await User.deleteOne({ _id: user._id })

    return res.status(200).json({ message: 'Utilisateur supprimé' })
  } catch (error) {
    return handleControllerError(res, error)
  }
}
