import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getUserRole }                   from 'lib/tool/user-role'
import { useAppSelector }                from 'app/hook'
import { canManage } from 'lib/admin/contracts'
import { PATH }                          from 'route/path'
import type { UserRole }                 from 'types/model'

interface ProtectedRouteProps {
  roles?: UserRole[]
  permission?: 'manage:any'
}

const AppProtectedRoute = ({ roles, permission }: ProtectedRouteProps) => {
  const location = useLocation()
  const user     = useAppSelector((state) => state.auth.user)

  if (!user) {
    return <Navigate to={PATH.AUTH.LOG_IN} replace state={{ from: location }} />
  }

  if (permission && !canManage(user)) return <Navigate to={PATH.ROOT} replace />

  if (roles && !roles.includes(getUserRole(user))) {
    return <Navigate to={PATH.ROOT} replace />
  }

  return <Outlet />
}


export default AppProtectedRoute
