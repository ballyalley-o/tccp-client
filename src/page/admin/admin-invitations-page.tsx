import { paginationLabel } from 'lib/admin/labels'
import { ACTIVE_LOCALE_KEY } from 'config/locale.config'
import { transl } from 'lib/tool'
import AdminStatusChip from './components/admin-status-chip'
import AdminTableContainer from './components/admin-table-container'
import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardContent, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Pagination, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useAppSelector } from 'app/hook'
import { adminRequest, errorMessage, mutation } from 'lib/admin/api'
import { invitationStatus, reasonValid, type AdminList, type Invitation } from 'lib/admin/contracts'
const initial = { email: '', firstname: '', lastname: '', reason: '' }
export default function AdminInvitationsPage() {
  const token = useAppSelector(state => state.auth.token)
  const [form, setForm] = useState(initial)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<AdminList<Invitation> | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [reason, setReason] = useState('')
  const [action, setAction] = useState<{ invitation: Invitation; type: 'resend' | 'revoke' } | null>(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(timer) }, [])
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(''); setResult(null)
    adminRequest<AdminList<Invitation>>(`/trainer-invitations?page=${page}&limit=25`, token, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setResult(result) })
      .catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [token, page, reload])
  const create = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy || !reasonValid(form.reason)) return
    setBusy(true); setFormError(''); setNotice('')
    try {
      await adminRequest('/trainer-invitations', token, mutation({ email: form.email.trim(), firstname: form.firstname.trim(), lastname: form.lastname.trim(), reason: form.reason.trim() }))
      setNotice(transl('admin_console.invitation_sent', { email: form.email.trim() }))
      setForm(initial); setPage(1)
    } catch (error) { setFormError(errorMessage(error)) } finally { setBusy(false); setReload(n => n + 1) }
  }
  const submitAction = async () => {
    if (!action || busy || !reasonValid(reason)) return
    setBusy(true); setActionError(''); setNotice('')
    try {
      await adminRequest(`/trainer-invitations/${action.invitation._id}/${action.type}`, token, mutation({ reason: reason.trim() }))
      setNotice(action.type === 'resend' ? transl('admin_console.invitation_resent', { email: action.invitation.email }) : transl('admin_console.invitation_revoked'))
      setAction(null)
    } catch (error) { setActionError(errorMessage(error)) } finally { setBusy(false); setReload(n => n + 1) }
  }
  return <Stack spacing={3}>
    <Typography variant="h4">{transl('admin_console.invitations')}</Typography>
    <Typography color="text.secondary">{transl('admin_console.invite_help')}</Typography>
    {notice && <Alert severity="success">{notice}</Alert>}
    <Card variant="outlined"><CardContent><Stack component="form" spacing={2} onSubmit={event => void create(event)}>
      <Typography variant="h6">{transl('admin_console.invite')}</Typography>
      {formError && <Alert severity="error">{formError}</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField required label={transl('admin_console.first_name')} value={form.firstname} onChange={event => setForm({ ...form, firstname: event.target.value })} inputProps={{ minLength: 3, maxLength: 60 }} fullWidth />
        <TextField label={transl('admin_console.last_name')} value={form.lastname} onChange={event => setForm({ ...form, lastname: event.target.value })} inputProps={{ maxLength: 60 }} fullWidth />
      </Stack>
      <TextField required type="email" label={transl('admin_console.trainer_email')} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} inputProps={{ maxLength: 254 }} />
      <TextField required label={transl('admin_console.reason_invitation')} value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} inputProps={{ minLength: 3, maxLength: 500 }} helperText={transl('admin_console.audit_saved')} />
      <Button type="submit" variant="contained" disabled={busy || !reasonValid(form.reason)}>{busy ? transl('admin_console.working') : transl('admin_console.send_invitation')}</Button>
    </Stack></CardContent></Card>
    {error && <Alert severity="error" action={<Button onClick={() => setReload(n => n + 1)}>{transl('admin_console.retry')}</Button>}>{error}</Alert>}
    {loading ? <CircularProgress aria-label={transl('admin_console.loading_invitations')} /> : result && <>
      <AdminTableContainer><Table aria-label={transl('admin_console.invitations')}><TableHead><TableRow>{[transl('admin_console.role_trainer'), transl('admin_console.status'), transl('admin_console.expires'), transl('admin_console.actions')].map(title => <TableCell key={title}>{title}</TableCell>)}</TableRow></TableHead><TableBody>
        {result.data.map(invitation => <TableRow key={invitation._id}><TableCell><Typography variant="body2" fontWeight={600}>{invitation.firstname} {invitation.lastname}</Typography><Typography variant="caption" color="text.secondary">{invitation.email}</Typography></TableCell><TableCell><AdminStatusChip status={invitationStatus(invitation, now)} /></TableCell><TableCell><Typography variant="body2">{new Date(invitation.expiresAt).toLocaleDateString(ACTIVE_LOCALE_KEY)}</Typography><Typography variant="caption" color="text.secondary">{new Date(invitation.expiresAt).toLocaleTimeString(ACTIVE_LOCALE_KEY, { hour: '2-digit', minute: '2-digit' })}</Typography></TableCell>
          <TableCell>{['pending', 'sent', 'failed'].includes(invitation.state) && <Stack direction="row" spacing={1}>{(['resend', 'revoke'] as const).map(type => <Button key={type} disabled={busy} onClick={() => { setAction({ invitation, type }); setReason(''); setActionError('') }}>{type === 'resend' ? transl('admin_console.resend') : transl('admin_console.revoke')}</Button>)}</Stack>}</TableCell></TableRow>)}
        {result.data.length === 0 && <TableRow><TableCell colSpan={4}>{transl('admin_console.no_invitations')}</TableCell></TableRow>}
      </TableBody></Table></AdminTableContainer>
      <Pagination getItemAriaLabel={paginationLabel} count={Math.max(1, result.pagination.pages)} page={page} onChange={(_event, next) => setPage(next)} aria-label={transl('admin_console.invitation_pages')} />
    </>}
    <Dialog open={Boolean(action)} onClose={() => { if (!busy) setAction(null) }} fullWidth maxWidth="sm"><DialogTitle>{action?.type === 'resend' ? transl('admin_console.replace_invitation') : transl('admin_console.revoke_invitation')}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}><Typography>{action?.invitation.email}</Typography><Alert severity="warning">{transl('admin_console.old_link_warning')}</Alert>{actionError && <Alert severity="error">{actionError}</Alert>}<TextField autoFocus required label={transl('admin_console.reason')} value={reason} onChange={event => setReason(event.target.value)} inputProps={{ minLength: 3, maxLength: 500 }} /></Stack></DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setAction(null)}>{transl('admin_console.cancel')}</Button><Button variant="contained" disabled={busy || !reasonValid(reason)} onClick={() => void submitAction()}>{busy ? transl('admin_console.working') : transl('admin_console.confirm')}</Button></DialogActions>
    </Dialog>
  </Stack>
}
