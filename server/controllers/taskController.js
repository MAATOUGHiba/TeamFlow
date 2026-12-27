import Project from '../models/Project.js'
import Task from '../models/Task.js'
import { handleControllerError } from '../utils/handleControllerError.js'

async function assignedUserIsMember(projectId, assignedTo) {
  const filter = assignedTo ? { _id: projectId, members: assignedTo } : { _id: projectId }
  return Boolean(await Project.exists(filter))
}

export async function getTasks(req, res) {
  try {
    const filter = req.user.role === 'admin' ? {} : { assignedTo: req.user._id }
    const tasks = await Task.find(filter)
      .populate('project', 'title deadline')
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 })
    return res.status(200).json(tasks)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function getTask(req, res) {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'title deadline')
      .populate('assignedTo', 'name email')
    if (!task) return res.status(404).json({ message: 'Tâche introuvable' })

    const isAssignedUser = task.assignedTo?._id.equals(req.user._id)
    if (req.user.role !== 'admin' && !isAssignedUser) {
      return res.status(403).json({ message: 'Cette tâche ne vous est pas accessible' })
    }
    return res.status(200).json(task)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function createTask(req, res) {
  try {
    const { title, description, project, assignedTo, status, priority, dueDate } = req.body
    if (!(await assignedUserIsMember(project, assignedTo))) {
      return res.status(400).json({ message: 'La personne assignée doit être membre du projet' })
    }

    const task = await Task.create({ title, description, project, assignedTo, status, priority, dueDate })
    await task.populate('project', 'title deadline')
    await task.populate('assignedTo', 'name email')
    return res.status(201).json(task)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateTask(req, res) {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: 'Tâche introuvable' })

    const projectId = req.body.project || task.project
    const assignedTo = req.body.assignedTo === undefined ? task.assignedTo : req.body.assignedTo
    if (!(await assignedUserIsMember(projectId, assignedTo))) {
      return res.status(400).json({ message: 'La personne assignée doit être membre du projet' })
    }

    for (const field of ['title', 'description', 'project', 'assignedTo', 'status', 'priority', 'dueDate']) {
      if (req.body[field] !== undefined) task[field] = req.body[field]
    }
    await task.save()
    await task.populate('project', 'title deadline')
    await task.populate('assignedTo', 'name email')
    return res.status(200).json(task)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateTaskStatus(req, res) {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: 'Tâche introuvable' })

    const isAssignedUser = task.assignedTo?.equals(req.user._id)
    if (req.user.role !== 'admin' && !isAssignedUser) {
      return res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres tâches' })
    }

    task.status = req.body.status
    await task.save()
    return res.status(200).json(task)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function deleteTask(req, res) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) return res.status(404).json({ message: 'Tâche introuvable' })
    return res.status(200).json({ message: 'Tâche supprimée' })
  } catch (error) {
    return handleControllerError(res, error)
  }
}
