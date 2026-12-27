import express from 'express'
import {
  createTask,
  deleteTask,
  getTask,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js'
import { adminOnly, protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect)
router.get('/', getTasks)
router.get('/:id', getTask)
router.post('/', adminOnly, createTask)
router.put('/:id', adminOnly, updateTask)
router.patch('/:id/status', updateTaskStatus)
router.delete('/:id', adminOnly, deleteTask)

export default router
