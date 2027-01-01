import express from 'express'
import { getHistory } from '../controllers/historyController.js'
import { adminOnly, protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect, adminOnly)
router.get('/', getHistory)

export default router
