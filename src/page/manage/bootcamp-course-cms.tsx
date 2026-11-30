import { transl } from 'lib/tool'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector } from 'app/hook'
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Grid2, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { apiRequest } from 'lib/api'
import type { ApiCollection, Bootcamp, Course } from 'types/model'
import { PATH } from 'route/path'

const idOf = (bootcamp: Course['bootcamp']) => typeof bootcamp === 'string' ? bootcamp : bootcamp?._id || ''
const validId = (id: string) => /^[a-f0-9]{24}$/i.test(id)
type Draft = { name: string; description: string; website: string; phone: string; email: string; duration: string }
const draftOf = (b: Bootcamp): Draft => ({ name: b.name || '', description: b.description || '', website: b.website || '', phone: b.phone || '', email: b.email || '', duration: b.duration || '' })

export default function BootcampCourseCms() {
  const token = useAppSelector(state => state.auth.token)
  const [bootcamps, setBootcamps] = useState<Bootcamp[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [bootcampId, setBootcampId] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [selectedCourse, setSelectedCourse] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const selectedBootcamp = bootcamps.find(b => b._id === bootcampId)
  const assigned = useMemo(() => courses.filter(c => idOf(c.bootcamp) === bootcampId), [courses, bootcampId])
  const available = useMemo(() => courses.filter(c => idOf(c.bootcamp) !== bootcampId), [courses, bootcampId])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [b, c] = await Promise.all([apiRequest<ApiCollection<Bootcamp>>('/bootcamp'), apiRequest<ApiCollection<Course>>('/course')])
      setBootcamps(b.data || [])
      setCourses(c.data || [])
      setBootcampId(prev => prev || b.data?.[0]?._id || '')
    } catch (err) { setError(err instanceof Error ? err.message : transl('bootcamp_cms.load_error')) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => { setDraft(selectedBootcamp ? draftOf(selectedBootcamp) : null); setSelectedCourse('') }, [selectedBootcamp])

  const saveBootcamp = async () => {
    if (!selectedBootcamp || !draft) return
    setBusy(true); setError(''); setNotice('')
    try {
      await apiRequest('/bootcamp/' + selectedBootcamp._id, { method: 'PUT', token, body: JSON.stringify(draft) })
      setNotice(transl('bootcamp_cms.saved'))
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : transl('bootcamp_cms.save_error')) }
    finally { setBusy(false) }
  }

  const assign = async (course: Course) => {
    if (!validId(bootcampId)) return
    setBusy(true); setError(''); setNotice('')
    try {
      await apiRequest('/course/' + course._id, { method: 'PUT', token, body: JSON.stringify({ bootcamp: bootcampId }) })
      setNotice(transl('bootcamp_cms.assigned_notice', { course: course.title, bootcamp: selectedBootcamp?.name || '' }))
      setSelectedCourse('')
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : transl('bootcamp_cms.assign_error')) }
    finally { setBusy(false) }
  }

  return <Stack spacing={3}>
    <Box><Typography variant="h4" fontWeight={700}>{transl('bootcamp_cms.title')}</Typography><Typography color="text.secondary">{transl('bootcamp_cms.description')}</Typography></Box>
    {error && <Alert severity="error">{error}</Alert>}
    {notice && <Alert severity="success">{notice}</Alert>}
    {loading && <CircularProgress />}
    {!loading && bootcamps.length === 0 && <Alert severity="info">{transl('bootcamp_cms.empty')}</Alert>}
    {bootcamps.length > 0 && <TextField select label={transl('bootcamp_cms.select')} fullWidth value={bootcampId} onChange={e => setBootcampId(e.target.value)}>
      {bootcamps.map(b => <MenuItem key={b._id} value={b._id}>{b.name}</MenuItem>)}
    </TextField>}
    {selectedBootcamp && draft && <Grid2 container spacing={3}>
      <Grid2 size={{ xs: 12, lg: 5 }}><Card><CardContent><Stack spacing={2}>
        <Typography variant="h6">{transl('bootcamp_cms.edit')}</Typography>
        <TextField label={transl('bootcamp_cms.name')} value={draft.name} required onChange={e => setDraft({ ...draft, name: e.target.value })} />
        <TextField label={transl('bootcamp_cms.field_description')} multiline minRows={3} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} />
        <TextField label={transl('bootcamp_cms.duration')} value={draft.duration} onChange={e => setDraft({ ...draft, duration: e.target.value })} />
        <TextField label={transl('bootcamp_cms.website')} value={draft.website} onChange={e => setDraft({ ...draft, website: e.target.value })} />
        <TextField label={transl('admin_console.email')} value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })} />
        <TextField label={transl('bootcamp_cms.phone')} value={draft.phone} onChange={e => setDraft({ ...draft, phone: e.target.value })} />
        <Button variant="contained" disabled={busy || !draft.name.trim()} onClick={saveBootcamp}>{transl('bootcamp_cms.save')}</Button>
      </Stack></CardContent></Card></Grid2>
      <Grid2 size={{ xs: 12, lg: 7 }}><Stack spacing={2}>
        <Card><CardContent><Stack spacing={2}><Typography variant="h6">{transl('bootcamp_cms.courses_in', { name: selectedBootcamp.name })}</Typography>
          <Chip sx={{ alignSelf: 'start' }} label={transl('bootcamp_cms.assigned_count', { count: assigned.length })} />
          {assigned.length === 0 && <Alert severity="info">{transl('bootcamp_cms.no_courses')}</Alert>}
          {assigned.map(c => <Stack key={c._id} direction="row" alignItems="center" justifyContent="space-between" spacing={1}><Typography>{c.title}</Typography><Button component={Link} to={PATH.COURSE.ROOT + '/' + c._id} size="small">{transl('bootcamp_cms.view')}</Button></Stack>)}
        </Stack></CardContent></Card>
        <Card><CardContent><Stack spacing={2}><Typography variant="h6">{transl('bootcamp_cms.browse_assign')}</Typography>
          <Typography color="text.secondary">{transl('bootcamp_cms.assignment_help')}</Typography>
          <TextField select label={transl('bootcamp_cms.available')} value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} fullWidth>
            <MenuItem value="">{transl('bootcamp_cms.choose')}</MenuItem>
            {available.map(c => <MenuItem key={c._id} value={c._id}>{c.title} — {idOf(c.bootcamp) ? transl('bootcamp_cms.elsewhere') : transl('admin_console.unassigned')}</MenuItem>)}
          </TextField>
          <Button variant="contained" disabled={busy || !selectedCourse} onClick={() => { const c = courses.find(x => x._id === selectedCourse); if (c) void assign(c) }}>{transl('bootcamp_cms.assign')}</Button>
          <Divider />
          <Button component={Link} to={PATH.COURSE.ROOT}>{transl('bootcamp_cms.catalogue')}</Button>
        </Stack></CardContent></Card>
      </Stack></Grid2>
    </Grid2>}
  </Stack>
}

