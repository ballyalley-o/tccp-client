import { transl } from 'lib/tool'
import { Box, Card, CardActionArea, CardContent, Grid2, Stack, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { PATH } from 'route/path'
import { AdminPanelSettings, People, School, MenuBook, PersonAdd, Security } from '@mui/icons-material'

const sections = [
  { title: transl('admin_console.users'), description: transl('admin_console.users_description'), icon: People, path: PATH.ADMIN.USER, ready: true },
  { title: transl('bootcamps'), description: transl('admin_console.bootcamps_description'), icon: School, path: PATH.ADMIN.BOOTCAMP, ready: true },
  { title: transl('admin_console.courses'), description: transl('admin_console.courses_description'), icon: MenuBook, path: PATH.COURSE.ROOT, ready: true },
  { title: transl('admin_console.invitations'), description: transl('admin_console.invitations_description'), icon: PersonAdd, path: PATH.ADMIN.INVITATIONS, ready: true },
  { title: transl('admin_console.security'), description: transl('admin_console.security_description'), icon: Security, path: PATH.ADMIN.SECURITY, ready: true }
]
export default function AdminOverviewPage() {
  return <Stack spacing={3}>
    <Box><Stack direction="row" spacing={1} alignItems="center"><AdminPanelSettings color="primary" /><Typography variant="h4" fontWeight={700}>{transl('admin_console.title')}</Typography></Stack><Typography color="text.secondary">{transl('admin_console.platform_description')}</Typography></Box>
    <Grid2 container spacing={2}>{sections.map(item => <Grid2 key={item.title} size={{ xs: 12, sm: 6, lg: 4 }}>
      <Card variant="outlined" sx={{ height: '100%' }}>
        <CardActionArea component={item.ready ? Link : 'div'} to={item.ready ? item.path : undefined} disabled={!item.ready} sx={{ height: '100%' }}>
          <CardContent><Stack spacing={2}><item.icon color={item.ready ? 'primary' : 'disabled'} /><Typography variant="h6">{item.title}</Typography><Typography color="text.secondary">{item.description}</Typography><Typography variant="caption" color={item.ready ? 'primary' : 'text.disabled'}>{item.ready ? transl('admin_console.open') : transl('admin_console.planned')}</Typography></Stack></CardContent>
        </CardActionArea>
      </Card>
    </Grid2>)}</Grid2>
  </Stack>
}

