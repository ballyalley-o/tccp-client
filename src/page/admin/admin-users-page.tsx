import AdminStatusChip from './components/admin-status-chip'
import AdminTableContainer from './components/admin-table-container'
import { useEffect, useState } from 'react'
import { Alert, Avatar, Button, Card, CardContent, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Pagination, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useAppDispatch, useAppSelector } from 'app/hook'
import { clearSession } from 'app/store/slice/auth/auth-slice'
import { asQueryString } from 'lib/api'
import { adminRequest, errorMessage, mutation } from 'lib/admin/api'
import { reasonValid, roleLabel, userLabel, type AdminList, type AdminResult, type AdminRole, type AdminUser } from 'lib/admin/contracts'

type Action = 'role' | 'status' | 'password-reset' | 'revoke-sessions'
const titles: Record<Action, string> = { role: 'Assign role', status: 'Change account status', 'password-reset': 'Email password reset', 'revoke-sessions': 'Revoke all sessions' }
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
      setNotice(action === 'password-reset' ? `Password reset instructions sent to ${user.email}. Previous sessions were revoked.` : `${titles[action]} completed for ${userLabel(user)}.`)
      setSelected(null); setReload(n => n + 1)
    } catch (error) { setActionError(errorMessage(error)) } finally { setBusy(false) }
  }
  return <Stack spacing={3}>
    <Typography variant="h4">{security ? 'Account security' : 'Users & roles'}</Typography>
    <Typography color="text.secondary">{security ? 'Send secure password reset emails, suspend access, or sign an account out everywhere.' : 'Search accounts, assign existing roles, and manage access.'}</Typography>
    {notice && <Alert severity="success">{notice}</Alert>}
    <Card variant="outlined"><CardContent>
      <Stack component="form" direction={{ xs: 'column', md: 'row' }} spacing={2} onSubmit={event => { event.preventDefault(); setQuery(search.trim()); setPage(1) }}>
        <TextField label="Search names, email or username" value={search} onChange={event => setSearch(event.target.value)} inputProps={{ maxLength: 100 }} fullWidth />
        <TextField select label="Status" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }} sx={{ minWidth: 170 }}>
          <MenuItem value="">All statuses</MenuItem>{['active', 'suspended', 'archived', 'pending_deletion', 'deleted'].map(s => <MenuItem key={s} value={s}>{s.replaceAll('_', ' ')}</MenuItem>)}
        </TextField>
        <TextField select label="Role" value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1) }} sx={{ minWidth: 150 }}>
          <MenuItem value="">All roles</MenuItem>{roles.map(role => <MenuItem key={role._id} value={role._id}>{role.label || role.name}</MenuItem>)}
        </TextField>
        <Button type="submit" variant="contained">Search</Button>
      </Stack>
    </CardContent></Card>
    {error && <Alert severity="error" action={<Button onClick={() => setReload(n => n + 1)}>Retry</Button>}>{error}</Alert>}
    {loading ? <CircularProgress aria-label="Loading users" /> : result && <>
      <Typography variant="body2">{result.pagination.total} accounts</Typography>
      <AdminTableContainer><Table aria-label="User directory"><TableHead><TableRow>{['User', 'Email', 'Role', 'Status', 'Actions'].map(title => <TableCell key={title}>{title}</TableCell>)}</TableRow></TableHead>
        <TableBody>{result.data.map(user => {
          const editable = ['active', 'suspended'].includes(user.status)
          const self = user._id === currentId
          return <TableRow key={user._id}><TableCell><Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ width: 36, height: 36, bgcolor: 'action.selected', color: 'primary.main', fontSize: '0.875rem', fontWeight: 700 }}>{userLabel(user).slice(0, 2).toUpperCase()}</Avatar>
              <Stack><Typography variant="body2" fontWeight={600}>{userLabel(user)}{self ? ' (you)' : ''}</Typography><Typography variant="caption" color="text.secondary">@{user.username}</Typography></Stack>
            </Stack></TableCell><TableCell><Typography variant="body2" color="text.secondary">{user.email}</Typography></TableCell><TableCell><Typography variant="body2" fontWeight={500}>{roleLabel(user.role)}</Typography></TableCell><TableCell><AdminStatusChip status={user.status} /></TableCell>
            <TableCell><Stack direction="row" useFlexGap flexWrap="wrap" gap={0.5}>
              {!security && <Button size="small" disabled={!editable || self} onClick={() => open(user, 'role')}>Assign role</Button>}
              <Button size="small" disabled={!editable || self} onClick={() => open(user, 'status')}>{user.status === 'active' ? 'Suspend' : 'Reactivate'}</Button>
              <Button size="small" disabled={user.status !== 'active'} onClick={() => open(user, 'password-reset')}>Password reset</Button>
              <Button size="small" disabled={!editable} onClick={() => open(user, 'revoke-sessions')}>Revoke sessions</Button>
            </Stack></TableCell></TableRow>
        })}{result.data.length === 0 && <TableRow><TableCell colSpan={5}>No accounts match these filters.</TableCell></TableRow>}</TableBody>
      </Table></AdminTableContainer>
      <Pagination count={Math.max(1, result.pagination.pages)} page={page} onChange={(_event, next) => setPage(next)} aria-label="User pages" />
    </>}
    <Dialog open={Boolean(selected)} onClose={() => { if (!busy) setSelected(null) }} fullWidth maxWidth="sm">
      <DialogTitle>{selected ? titles[selected.action] : ''}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{selected?.user.email}</Typography>
        <Alert severity="warning">This action signs the account out of all existing sessions. {selected?.action === 'password-reset' ? 'A single-use reset link will be emailed; no password is set here.' : ''}{selected?.user._id === currentId ? ' You will need to sign in again.' : ''}</Alert>
        {actionError && <Alert severity="error">{actionError}</Alert>}
        {selected?.action === 'role' && <TextField select label="New role" value={value} onChange={event => setValue(event.target.value)}>{roles.map(role => <MenuItem key={role._id} value={role._id} disabled={role.name === 'admin' && !selected.user.organization}>{role.label || role.name}{role.name === 'admin' && !selected.user.organization ? ' (organization required)' : ''}</MenuItem>)}</TextField>}
        {selected?.action === 'status' && <TextField select label="New account status" value={value} onChange={event => setValue(event.target.value)}><MenuItem value="active">Active</MenuItem><MenuItem value="suspended">Suspended</MenuItem></TextField>}
        <TextField autoFocus required multiline label="Reason for this change" value={reason} onChange={event => setReason(event.target.value)} inputProps={{ minLength: 3, maxLength: 500 }} helperText="3–500 characters. Saved in the audit history." />
      </Stack></DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setSelected(null)}>Cancel</Button><Button variant="contained" disabled={busy || !reasonValid(reason) || (selected?.action === 'role' && !value)} onClick={() => void submit()}>{busy ? 'Working…' : 'Confirm action'}</Button></DialogActions>
    </Dialog>
  </Stack>
}
