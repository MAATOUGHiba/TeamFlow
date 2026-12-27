import express from 'express'
import {
  createReport,
  deleteReport,
  getReport,
  getReports,
  updateReport,
} from '../controllers/reportController.js'
import { protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect)
router.get('/', getReports)
router.get('/:id', getReport)
router.post('/', createReport)
router.put('/:id', updateReport)
router.delete('/:id', deleteReport)

export default router
