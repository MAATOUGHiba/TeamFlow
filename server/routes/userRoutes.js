import express from 'express'
import { deleteUser, getUser, getUsers, updateUser } from '../controllers/userController.js'
import { adminOnly, protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.use(protect, adminOnly)
router.get('/', getUsers)
router.get('/:id', getUser)
router.put('/:id', updateUser)
router.delete('/:id', deleteUser)

export default router
