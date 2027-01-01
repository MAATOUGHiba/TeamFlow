import Project from '../models/Project.js'
import { handleControllerError } from '../utils/handleControllerError.js'

export async function getHistory(req, res) {
  try {
    const projects = await Project.find({ 'history.0': { $exists: true } })
      .select('title history')
      .populate('history.actor', 'name email')

    const history = projects.flatMap((project) => project.history.map((entry) => ({
      id: entry._id,
      projectId: project._id,
      projectTitle: project.title,
      entityType: entry.entityType,
      entityId: entry.entityId,
      entityName: entry.entityName,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      actor: entry.actor,
      createdAt: entry.createdAt,
    })))
      .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))

    return res.status(200).json(history)
  } catch (error) {
    return handleControllerError(res, error)
  }
}
