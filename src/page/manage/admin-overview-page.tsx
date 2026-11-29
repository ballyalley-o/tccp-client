import { Box, Card, CardActionArea, CardContent, Grid2, Stack, Typography, Alert } from '@mui/material'
import { Link } from 'react-router-dom'
import { PATH } from 'route/path'
import { AdminPanelSettings, People, School, MenuBook, PersonAdd, Security } from '@mui/icons-material'

const sections = [
  { title: 'Users & roles', description: 'User directory, access and role assignments', icon: People, path: PATH.ADMIN.USER, ready: false },
  { title: 'Bootcamps', description: 'Edit bootcamps and assign existing courses', icon: School, path: PATH.ADMIN.BOOTCAMP, ready: true },
  { title: 'Courses & learning', description: 'Browse courses, modules, lectures and quizzes', icon: MenuBook, path: PATH.COURSE.ROOT, ready: true },
  { title: 'Trainer invitations', description: 'Invite trainers and manage pending invitations', icon: PersonAdd, path: '', ready: false },
  { title: 'Account security', description: 'Password reset and account access controls', icon: Security, path: '', ready: false }
]
export default function AdminOverviewPage() {
  return <Stack spacing={3}>
    <Box><Stack direction="row" spacing={1} alignItems="center"><AdminPanelSettings color="primary" /><Typography variant="h4" fontWeight={700}>Admin Console</Typography></Stack><Typography color="text.secondary">Manage your learning platform in one place.</Typography></Box>
    <Alert severity="info">User administration, trainer invitations and password reset workflows require backend endpoints and permissions. These features are not enabled yet.</Alert>
    <Grid2 container spacing={2}>{sections.map(item => <Grid2 key={item.title} size={{ xs: 12, sm: 6, lg: 4 }}>
      <Card variant="outlined" sx={{ height: '100%' }}>
        <CardActionArea component={item.ready ? Link : 'div'} to={item.ready ? item.path : undefined} disabled={!item.ready} sx={{ height: '100%' }}>
          <CardContent><Stack spacing={2}><item.icon color={item.ready ? 'primary' : 'disabled'} /><Typography variant="h6">{item.title}</Typography><Typography color="text.secondary">{item.description}</Typography><Typography variant="caption" color={item.ready ? 'primary' : 'text.disabled'}>{item.ready ? 'Open management' : 'Planned — backend required'}</Typography></Stack></CardContent>
        </CardActionArea>
      </Card>
    </Grid2>)}</Grid2>
  </Stack>
}
