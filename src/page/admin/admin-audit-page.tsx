import { auditActionLabel, statusLabel, paginationLabel } from 'lib/admin/labels'
import { ACTIVE_LOCALE_KEY } from 'config/locale.config'
import { transl } from 'lib/tool'
import AdminTableContainer from './components/admin-table-container'
import { useEffect, useState } from 'react'
import { Alert, Button, CircularProgress, Pagination, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useAppSelector } from 'app/hook'
import { adminRequest, errorMessage } from 'lib/admin/api'
import { asQueryString } from 'lib/api'
import type { AdminList, AuditEvent } from 'lib/admin/contracts'
export default function AdminAuditPage() {
  const token = useAppSelector(state => state.auth.token)
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState('')
  const [target, setTarget] = useState('')
  const [reload, setReload] = useState(0)
  const [data, setData] = useState<AdminList<AuditEvent> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(''); setData(null)
    adminRequest<AdminList<AuditEvent>>('/audit-logs' + asQueryString({ page, limit: 25, target }), token, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result) })
      .catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [token, page, target, reload])
  return <Stack spacing={3}><Typography variant="h4">{transl('admin_console.audit_title')}</Typography>
    <Stack component="form" direction="row" spacing={2} onSubmit={event => { event.preventDefault(); setTarget(draft.trim()); setPage(1) }}>
      <TextField label={transl('admin_console.filter_target')} value={draft} onChange={event => setDraft(event.target.value)} inputProps={{ maxLength: 100 }} fullWidth /><Button type="submit">{transl('admin_console.filter')}</Button>
    </Stack>
    {error && <Alert severity="error" action={<Button onClick={() => setReload(n => n + 1)}>{transl('admin_console.retry')}</Button>}>{error}</Alert>}
    {loading ? <CircularProgress aria-label={transl('admin_console.loading_audit')} /> : data && <>
      <AdminTableContainer><Table aria-label={transl('admin_console.audit_title')}><TableHead><TableRow>{[transl('admin_console.when'), transl('admin_console.action'), transl('admin_console.actor'), transl('admin_console.target'), transl('admin_console.change_reason')].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead><TableBody>
        {data.data.map(event => <TableRow key={event._id}><TableCell>{new Date(event.createdAt).toLocaleString(ACTIVE_LOCALE_KEY)}</TableCell><TableCell>{auditActionLabel(event.action)}</TableCell><TableCell>{event.actor || transl('admin_console.unauthenticated')}</TableCell><TableCell>{event.target}</TableCell><TableCell>
          {event.details?.reason}<Typography variant="body2">{event.details?.email}</Typography>
          {event.details?.before && <Typography variant="caption" display="block">{transl('admin_console.before')} {event.details.before.status ? statusLabel(event.details.before.status) : ''} {event.details.before.role}</Typography>}
          {event.details?.after && <Typography variant="caption" display="block">{transl('admin_console.after')} {event.details.after.status ? statusLabel(event.details.after.status) : ''} {event.details.after.role}</Typography>}
        </TableCell></TableRow>)}
        {data.data.length === 0 && <TableRow><TableCell colSpan={5}>{transl('admin_console.no_audit')}</TableCell></TableRow>}
      </TableBody></Table></AdminTableContainer>
      <Pagination getItemAriaLabel={paginationLabel} count={Math.max(1, data.pagination.pages)} page={page} onChange={(_event, next) => setPage(next)} />
    </>}
  </Stack>
}
