import { roleLabel, statusLabel, paginationLabel } from 'lib/admin/labels'
import { transl } from 'lib/tool'
import AdminStatusChip from './components/admin-status-chip'
import AdminTableContainer from './components/admin-table-container'
import { useEffect, useState } from 'react'
import { Alert, Avatar, Button, Card, CardContent, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Pagination, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useAppDispatch, useAppSelector } from 'app/hook'
import { clearSession } from 'app/store/slice/auth/auth-slice'
import { asQueryString } from 'lib/api'
import { adminRequest, errorMessage, mutation } from 'lib/admin/api'
import { reasonValid, userLabel, type AdminList, type AdminResult, type AdminRole, type AdminUser } from 'lib/admin/contracts'

type Action = 'role' | 'status' | 'password-reset' | 'revoke-sessions'
const titles: Record<Action, string> = { role: transl('admin_console.assign_role'), status: transl('admin_console.change_status'), 'password-reset': transl('admin_console.email_reset'), 'revoke-sessions': transl('admin_console.revoke_all') }
export default function AdminUsersPage({ security = false }: { security?: boolean }) {
  const { token, user: current } = useAppSelector(state => state.auth)
  const dispatch = useAppDispatch()
  const currentId = current?._id || current?.id
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [roles, setRoles] = useState<AdminRole[]>([])
  const [result, setResult] = useState<AdminList<AdminUser> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState<{ user: AdminUser; action: Action } | null>(null)
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(''); setResult(null)
    const suffix = asQueryString({ search: query, status, role: roleFilter, page, limit: 25 })
    Promise.all([
      adminRequest<AdminList<AdminUser>>('/users' + suffix, token, { signal: controller.signal }),
      adminRequest<AdminResult<AdminRole[]>>('/roles', token, { signal: controller.signal })
    ]).then(([users, available]) => { if (!controller.signal.aborted) { setResult(users); setRoles(available.data) } })
      .catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [token, query, status, roleFilter, page, reload])
  const open = (user: AdminUser, action: Action) => {
    setSelected({ user, action }); setReason(''); setActionError('')
    setValue(action === 'role' ? (typeof user.role === 'object' ? user.role?._id || '' : user.role || '') : user.status === 'active' ? 'suspended' : 'active')
  }
  const submit = async () => {
    if (!selected || busy || !reasonValid(reason)) return
    setBusy(true); setActionError(''); setNotice('')
    try {
      const { user, action } = selected
      await adminRequest(`/users/${user._id}/${action}`, token, mutation({ reason: reason.trim(), ...(['role', 'status'].includes(action) ? { [action]: value } : {}) }, ['role', 'status'].includes(action) ? 'PATCH' : 'POST'))
      if (user._id === currentId) { dispatch(clearSession()); return }
      setNotice(action === 'password-reset' ? transl('admin_console.reset_sent', { email: user.email }) : transl('admin_console.action_completed', { action: titles[action], name: userLabel(user) }))
      setSelected(null); setReload(n => n + 1)
    } catch (error) { setActionError(errorMessage(error)) } finally { setBusy(false) }
  }
  return <Stack spacing={3}>
    <Typography variant="h4">{security ? transl('admin_console.security') : transl('admin_console.users')}</Typography>
    <Typography color="text.secondary">{security ? transl('admin_console.security_help') : transl('admin_console.users_help')}</Typography>
    {notice && <Alert severity="success">{notice}</Alert>}
    <Card variant="outlined"><CardContent>
      <Stack component="form" direction={{ xs: 'column', md: 'row' }} spacing={2} onSubmit={event => { event.preventDefault(); setQuery(search.trim()); setPage(1) }}>
        <TextField label={transl('admin_console.search_hint')} value={search} onChange={event => setSearch(event.target.value)} inputProps={{ maxLength: 100 }} fullWidth />
        <TextField select label={transl('admin_console.status')} value={status} onChange={event => { setStatus(event.target.value); setPage(1) }} sx={{ minWidth: 170 }}>
          <MenuItem value="">{transl('admin_console.all_statuses')}</MenuItem>{['active', 'suspended', 'archived', 'pending_deletion', 'deleted'].map(s => <MenuItem key={s} value={s}>{statusLabel(s)}</MenuItem>)}
        </TextField>
        <TextField select label={transl('admin_console.role')} value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1) }} sx={{ minWidth: 150 }}>
          <MenuItem value="">{transl('admin_console.all_roles')}</MenuItem>{roles.map(role => <MenuItem key={role._id} value={role._id}>{roleLabel(role)}</MenuItem>)}
        </TextField>
        <Button type="submit" variant="contained">{transl('admin_console.search')}</Button>
      </Stack>
    </CardContent></Card>
    {error && <Alert severity="error" action={<Button onClick={() => setReload(n => n + 1)}>{transl('admin_console.retry')}</Button>}>{error}</Alert>}
    {loading ? <CircularProgress aria-label={transl('admin_console.loading_users')} /> : result && <>
      <Typography variant="body2">{transl('admin_console.accounts_count', { count: result.pagination.total })}</Typography>
      <AdminTableContainer><Table aria-label={transl('admin_console.user_directory')}><TableHead><TableRow>{[transl('admin_console.role_user'), transl('admin_console.email'), transl('admin_console.role'), transl('admin_console.status'), transl('admin_console.actions')].map(title => <TableCell key={title}>{title}</TableCell>)}</TableRow></TableHead>
        <TableBody>{result.data.map(user => {
          const editable = ['active', 'suspended'].includes(user.status)
          const self = user._id === currentId
          return <TableRow key={user._id}><TableCell><Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ width: 36, height: 36, bgcolor: 'action.selected', color: 'primary.main', fontSize: '0.875rem', fontWeight: 700 }}>{userLabel(user).slice(0, 2).toUpperCase()}</Avatar>
              <Stack><Typography variant="body2" fontWeight={600}>{userLabel(user)}{self ? ` ${transl('admin_console.you')}` : ''}</Typography><Typography variant="caption" color="text.secondary">@{user.username}</Typography></Stack>
            </Stack></TableCell><TableCell><Typography variant="body2" color="text.secondary">{user.email}</Typography></TableCell><TableCell><Typography variant="body2" fontWeight={500}>{roleLabel(user.role)}</Typography></TableCell><TableCell><AdminStatusChip status={user.status} /></TableCell>
            <TableCell><Stack direction="row" useFlexGap flexWrap="wrap" gap={0.5}>
              {!security && <Button size="small" disabled={!editable || self} onClick={() => open(user, 'role')}>{transl('admin_console.assign_role')}</Button>}
              <Button size="small" disabled={!editable || self} onClick={() => open(user, 'status')}>{user.status === 'active' ? transl('admin_console.suspend') : transl('admin_console.reactivate')}</Button>
              <Button size="small" disabled={user.status !== 'active'} onClick={() => open(user, 'password-reset')}>{transl('admin_console.password_reset')}</Button>
              <Button size="small" disabled={!editable} onClick={() => open(user, 'revoke-sessions')}>{transl('admin_console.revoke_sessions')}</Button>
            </Stack></TableCell></TableRow>
        })}{result.data.length === 0 && <TableRow><TableCell colSpan={5}>{transl('admin_console.no_accounts')}</TableCell></TableRow>}</TableBody>
      </Table></AdminTableContainer>
      <Pagination getItemAriaLabel={paginationLabel} count={Math.max(1, result.pagination.pages)} page={page} onChange={(_event, next) => setPage(next)} aria-label={transl('admin_console.user_pages')} />
    </>}
    <Dialog open={Boolean(selected)} onClose={() => { if (!busy) setSelected(null) }} fullWidth maxWidth="sm">
      <DialogTitle>{selected ? titles[selected.action] : ''}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{selected?.user.email}</Typography>
        <Alert severity="warning">{transl('admin_console.session_warning')} {selected?.action === 'password-reset' ? transl('admin_console.reset_warning') : ''}{selected?.user._id === currentId ? ` ${transl('admin_console.sign_in_again')}` : ''}</Alert>
        {actionError && <Alert severity="error">{actionError}</Alert>}
        {selected?.action === 'role' && <TextField select label={transl('admin_console.new_role')} value={value} onChange={event => setValue(event.target.value)}>{roles.map(role => <MenuItem key={role._id} value={role._id} disabled={role.name === 'admin' && !selected.user.organization}>{roleLabel(role)}{role.name === 'admin' && !selected.user.organization ? ` ${transl('admin_console.organization_required')}` : ''}</MenuItem>)}</TextField>}
        {selected?.action === 'status' && <TextField select label={transl('admin_console.new_status')} value={value} onChange={event => setValue(event.target.value)}><MenuItem value="active">{transl('status_labels.active')}</MenuItem><MenuItem value="suspended">{transl('status_labels.suspended')}</MenuItem></TextField>}
        <TextField autoFocus required multiline label={transl('admin_console.reason_change')} value={reason} onChange={event => setReason(event.target.value)} inputProps={{ minLength: 3, maxLength: 500 }} helperText={transl('admin_console.reason_help')} />
      </Stack></DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setSelected(null)}>{transl('admin_console.cancel')}</Button><Button variant="contained" disabled={busy || !reasonValid(reason) || (selected?.action === 'role' && !value)} onClick={() => void submit()}>{busy ? transl('admin_console.working') : transl('admin_console.confirm_action')}</Button></DialogActions>
    </Dialog>
  </Stack>
}
