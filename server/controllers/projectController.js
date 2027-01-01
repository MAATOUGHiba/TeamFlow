import Project from '../models/Project.js'
import Report from '../models/Report.js'
import Task from '../models/Task.js'
import User from '../models/User.js'
import { handleControllerError } from '../utils/handleControllerError.js'

async function membersAreUsers(memberIds) {
  if (!Array.isArray(memberIds)) return false
  const matchingUsers = await User.countDocuments({ _id: { $in: memberIds }, role: 'user' })
  return matchingUsers === new Set(memberIds.map(String)).size
}

export async function getProjects(req, res) {
  try {
    const filter = req.user.role === 'admin' ? {} : { members: req.user._id }
    const projects = await Project.find(filter)
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })

    const projectIds = projects.map((project) => project._id)
    const tasks = projectIds.length
      ? await Task.find({ project: { $in: projectIds } }).select('project status')
      : []
    const taskCounts = new Map()

    for (const task of tasks) {
      const projectId = task.project.toString()
      const counts = taskCounts.get(projectId) || { total: 0, completed: 0 }
      counts.total += 1
      if (task.status === 'done') counts.completed += 1
      taskCounts.set(projectId, counts)
    }

    const projectsWithProgress = projects.map((project) => {
      const counts = taskCounts.get(project._id.toString()) || { total: 0, completed: 0 }
      const progress = counts.total ? Math.round((counts.completed / counts.total) * 100) : 0

      return {
        ...project.toObject(),
        taskCount: counts.total,
        completedTaskCount: counts.completed,
        progress,
      }
    })

    return res.status(200).json(projectsWithProgress)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function getProject(req, res) {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })

    const isMember = project.members.some((member) => member._id.equals(req.user._id))
    if (req.user.role !== 'admin' && !isMember) {
      return res.status(403).json({ message: 'Ce projet ne vous est pas accessible' })
    }

    return res.status(200).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateProjectStatus(req, res) {
  try {
    const allowedStatuses = ['planning', 'in_progress', 'completed']
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Statut de projet invalide' })
    }

    const project = await Project.findById(req.params.id)
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })

    const isMember = project.members.some((memberId) => memberId.equals(req.user._id))
    if (req.user.role !== 'admin' && !isMember) {
      return res.status(403).json({ message: 'Ce projet ne vous est pas accessible' })
    }

    const previousStatus = project.status || 'planning'
    if (previousStatus !== req.body.status) {
      project.status = req.body.status
      project.history.push({
        entityType: 'project',
        entityId: project._id,
        entityName: project.title,
        fromStatus: previousStatus,
        toStatus: req.body.status,
        actor: req.user._id,
      })
      await project.save()
    }

    await project.populate('members', 'name email role')
    await project.populate('createdBy', 'name email')
    return res.status(200).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function createProject(req, res) {
  try {
    const { title, description, deadline, members = [] } = req.body
    if (!(await membersAreUsers(members))) {
      return res.status(400).json({ message: 'La liste des membres contient un utilisateur invalide' })
    }

    const project = await Project.create({
      title,
      description,
      deadline,
      members,
      createdBy: req.user._id,
    })
    await project.populate('members', 'name email role')
    await project.populate('createdBy', 'name email')
    return res.status(201).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateProject(req, res) {
  try {
    const updates = {}
    for (const field of ['title', 'description', 'deadline']) {
      if (req.body[field] !== undefined) updates[field] = req.body[field]
    }

    if (req.body.members !== undefined) {
      return res.status(400).json({ message: 'Utilisez les routes de gestion des membres du projet' })
    }

    const project = await Project.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })
    return res.status(200).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function deleteProject(req, res) {
  try {
    const project = await Project.findByIdAndDelete(req.params.id)
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })

    await Task.deleteMany({ project: project._id })
    await Report.deleteMany({ project: project._id })
    return res.status(200).json({ message: 'Projet et données associées supprimés' })
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function addProjectMember(req, res) {
  try {
    const user = await User.findOne({ _id: req.body.userId, role: 'user' })
    if (!user) return res.status(404).json({ message: 'Membre introuvable' })

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: user._id } },
      { new: true }
    )
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })
    return res.status(200).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function removeProjectMember(req, res) {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $pull: { members: req.params.userId } },
      { new: true }
    )
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
    if (!project) return res.status(404).json({ message: 'Projet introuvable' })

    await Task.updateMany(
      { project: project._id, assignedTo: req.params.userId },
      { $unset: { assignedTo: 1 } }
    )
    return res.status(200).json(project)
  } catch (error) {
    return handleControllerError(res, error)
  }
}
