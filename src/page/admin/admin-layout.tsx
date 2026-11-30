import { transl } from 'lib/tool'
import { Button, Stack, Typography } from '@mui/material'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { PATH } from 'route/path'
const links = [ [transl('admin_console.users'), PATH.ADMIN.USER], [transl('admin_console.invitations'), PATH.ADMIN.INVITATIONS], [transl('admin_console.security'), PATH.ADMIN.SECURITY], [transl('admin_console.audit'), PATH.ADMIN.AUDIT] ]
export default function AdminLayout() {
  const location = useLocation()
  return <Stack spacing={3}>
    <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} alignItems="center">
      <Button component={Link} to={PATH.ADMIN.ROOT}>{transl('admin_console.title')}</Button>
      {links.map(([label, path]) => <Button key={path} component={Link} to={path} variant={location.pathname === path ? 'contained' : 'text'} aria-current={location.pathname === path ? 'page' : undefined}>{label}</Button>)}
    </Stack>
    <Typography variant="body2" color="text.secondary">{transl('admin_console.audit_note')}</Typography>
    <Outlet />
  </Stack>
}
