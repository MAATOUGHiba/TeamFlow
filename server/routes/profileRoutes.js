import express from 'express'
import { getMyProfile, updateMyProfile } from '../controllers/profileController.js'
import { protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect)
router.get('/me', getMyProfile)
router.put('/me', updateMyProfile)

export default router
