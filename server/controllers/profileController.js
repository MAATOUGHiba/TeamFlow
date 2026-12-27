import Profile from '../models/Profile.js'
import { handleControllerError } from '../utils/handleControllerError.js'

export async function getMyProfile(req, res) {
  try {
    const profile = await Profile.findOne({ user: req.user._id }).populate('user', 'name email role')
    if (!profile) return res.status(404).json({ message: 'Profil introuvable' })
    return res.status(200).json(profile)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateMyProfile(req, res) {
  try {
    const updates = {}
    for (const field of ['bio', 'position', 'phone']) {
      if (req.body[field] !== undefined) updates[field] = req.body[field]
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates, $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email role')

    return res.status(200).json(profile)
  } catch (error) {
    return handleControllerError(res, error)
  }
}
