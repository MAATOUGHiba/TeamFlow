import express from 'express'
import {
  addProjectMember,
  createProject,
  deleteProject,
  getProject,
  getProjects,
  removeProjectMember,
  updateProjectStatus,
  updateProject,
} from '../controllers/projectController.js'
import { adminOnly, protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect)
router.get('/', getProjects)
router.patch('/:id/status', updateProjectStatus)
router.get('/:id', getProject)
router.post('/', adminOnly, createProject)
router.put('/:id', adminOnly, updateProject)
router.delete('/:id', adminOnly, deleteProject)
router.post('/:id/members', adminOnly, addProjectMember)
router.delete('/:id/members/:userId', adminOnly, removeProjectMember)

export default router
