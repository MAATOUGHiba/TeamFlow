import Project from '../models/Project.js'
import Report from '../models/Report.js'
import { handleControllerError } from '../utils/handleControllerError.js'

export async function getReports(req, res) {
  try {
    let filter = {}
    if (req.user.role !== 'admin') {
      const projects = await Project.find({ members: req.user._id }).select('_id')
      filter = { project: { $in: projects.map((project) => project._id) } }
    }

    const reports = await Report.find(filter)
      .populate('project', 'title')
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
    return res.status(200).json(reports)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function getReport(req, res) {
  try {
    const report = await Report.findById(req.params.id)
      .populate('project', 'title members')
      .populate('author', 'name email')
    if (!report) return res.status(404).json({ message: 'Rapport introuvable' })

    if (!report.project) return res.status(404).json({ message: 'Projet du rapport introuvable' })
    const isProjectMember = report.project.members.some((memberId) => memberId.equals(req.user._id))
    if (req.user.role !== 'admin' && !isProjectMember) {
      return res.status(403).json({ message: 'Ce rapport ne vous est pas accessible' })
    }
    return res.status(200).json(report)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function createReport(req, res) {
  try {
    const { title, content, project } = req.body
    const projectExists = req.user.role === 'admin'
      ? await Project.exists({ _id: project })
      : await Project.exists({ _id: project, members: req.user._id })
    if (!projectExists) {
      return res.status(403).json({ message: 'Vous devez être membre du projet pour écrire un rapport' })
    }

    const report = await Report.create({ title, content, project, author: req.user._id })
    await report.populate('project', 'title')
    await report.populate('author', 'name email')
    return res.status(201).json(report)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function updateReport(req, res) {
  try {
    const report = await Report.findById(req.params.id)
    if (!report) return res.status(404).json({ message: 'Rapport introuvable' })
    if (req.user.role !== 'admin' && !report.author.equals(req.user._id)) {
      return res.status(403).json({ message: 'Vous pouvez uniquement modifier vos rapports' })
    }

    for (const field of ['title', 'content']) {
      if (req.body[field] !== undefined) report[field] = req.body[field]
    }
    await report.save()
    await report.populate('project', 'title')
    await report.populate('author', 'name email')
    return res.status(200).json(report)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export async function deleteReport(req, res) {
  try {
    const report = await Report.findById(req.params.id)
    if (!report) return res.status(404).json({ message: 'Rapport introuvable' })
    if (req.user.role !== 'admin' && !report.author.equals(req.user._id)) {
      return res.status(403).json({ message: 'Vous pouvez uniquement supprimer vos rapports' })
    }

    await report.deleteOne()
    return res.status(200).json({ message: 'Rapport supprimé' })
  } catch (error) {
    return handleControllerError(res, error)
  }
}
