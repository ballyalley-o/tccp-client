import { Button, Stack, Typography } from '@mui/material'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { PATH } from 'route/path'
const links = [ ['Users & roles', PATH.ADMIN.USER], ['Trainer invitations', PATH.ADMIN.INVITATIONS], ['Account security', PATH.ADMIN.SECURITY], ['Audit history', PATH.ADMIN.AUDIT] ]
export default function AdminLayout() {
  const location = useLocation()
  return <Stack spacing={3}>
    <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} alignItems="center">
      <Button component={Link} to={PATH.ADMIN.ROOT}>Admin Console</Button>
      {links.map(([label, path]) => <Button key={path} component={Link} to={path} variant={location.pathname === path ? 'contained' : 'text'} aria-current={location.pathname === path ? 'page' : undefined}>{label}</Button>)}
    </Stack>
    <Typography variant="body2" color="text.secondary">Administrative changes are recorded in the security audit history.</Typography>
    <Outlet />
  </Stack>
}
