import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectedRoute({ adminOnly = false }) {
  const { user, token } = useSelector((state) => state.auth)
  const location = useLocation()

  if (!token || !user) return <Navigate to="/login" replace state={{ from: location }} />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export default ProtectedRoute
