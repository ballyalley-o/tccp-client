import { transl } from 'lib/tool'
import { useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { apiRequest } from 'lib/api'
import { errorMessage, mutation } from 'lib/admin/api'
import { validPassword } from 'lib/admin/contracts'
import { useAppDispatch, useAppSelector } from 'app/hook'
import { fetchAccount, clearBearerToken } from 'app/store/slice/auth/auth-slice'
export default function AccountSecurityPage() {
  const token = useAppSelector(state => state.auth.token)
  const dispatch = useAppDispatch()
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy || !currentPassword || !validPassword(password) || password !== confirm) return
    setBusy(true); setError(''); setNotice('')
    try {
      await apiRequest('/auth/update-password', { ...mutation({ currentPassword, password }, 'PUT'), token, retries: 0 })
      // The server rotates its httpOnly cookie. Discard any older bearer token.
      dispatch(clearBearerToken()); await dispatch(fetchAccount())
      setCurrentPassword(''); setPassword(''); setConfirm(''); setNotice(transl('security.sessions_changed'))
    } catch (error) { setError(errorMessage(error)) } finally { setBusy(false) }
  }
  return <Card><CardContent><Stack component="form" spacing={2} onSubmit={event => void submit(event)}>
    <Typography variant="h4">{transl('security.change_title')}</Typography>
    {notice && <Alert severity="success">{notice}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    <TextField required type="password" autoComplete="current-password" label={transl('security.current_password')} value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
    <TextField required type="password" autoComplete="new-password" label={transl('security.new_password')} value={password} onChange={event => setPassword(event.target.value)} helperText={transl('security.password_help')} error={Boolean(password) && !validPassword(password)} />
    <TextField required type="password" autoComplete="new-password" label={transl('security.confirm_password')} value={confirm} onChange={event => setConfirm(event.target.value)} error={Boolean(confirm) && confirm !== password} />
    <Button type="submit" variant="contained" disabled={busy || !currentPassword || !validPassword(password) || password !== confirm}>{busy ? transl('security.saving') : transl('security.change_password')}</Button>
  </Stack></CardContent></Card>
}
