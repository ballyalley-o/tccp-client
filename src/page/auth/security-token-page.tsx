import { transl } from 'lib/tool'
import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { apiRequest } from 'lib/api'
import { errorMessage, mutation } from 'lib/admin/api'
import { validPassword, validUsername } from 'lib/admin/contracts'
import { useAppDispatch } from 'app/hook'
import { clearSession } from 'app/store/slice/auth/auth-slice'
import { PATH } from 'route/path'
import { securityToken } from 'lib/security-token'

export default function SecurityTokenPage({ invitation = false }: { invitation?: boolean }) {
  const dispatch = useAppDispatch()
  useEffect(() => () => securityToken.clear(), [])
  const [token, setToken] = useState(securityToken.value)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy || !token || !validPassword(password) || confirm !== password || (invitation && !validUsername(username))) return
    setBusy(true); setError('')
    try {
      await apiRequest(invitation ? '/admin/trainer-invitations/accept' : '/admin/security/reset-password', { ...mutation({ token, password, ...(invitation ? { username } : {}) }), retries: 0 })
      setDone(true); setToken(''); securityToken.clear(); setPassword(''); setConfirm(''); dispatch(clearSession())
    } catch (error) { setError(errorMessage(error)) } finally { setBusy(false) }
  }
  return <Card sx={{ width: '100%', maxWidth: 520 }}><CardContent><Stack spacing={3}>
    <Typography variant="h4">{invitation ? transl('security.accept_invitation') : transl('security.reset_title')}</Typography>
    {done ? <><Alert severity="success">{invitation ? transl('security.trainer_ready') : transl('security.password_changed')} {transl('security.signin_continue')}</Alert><Button component={Link} to={PATH.AUTH.LOG_IN} variant="contained">{transl('security.signin')}</Button></> : !token ? <Alert severity="warning">{transl('security.invalid_link')} {invitation ? transl('security.ask_invitation') : transl('security.reset_below')}</Alert> : <Stack component="form" spacing={2} onSubmit={event => void submit(event)}>
      {error && <Alert severity="error">{error} {invitation ? transl('security.invitation_retry') : transl('security.reset_retry')}</Alert>}
      {invitation && <TextField required autoComplete="username" label={transl('security.choose_username')} value={username} onChange={event => setUsername(event.target.value)} inputProps={{ minLength: 3, maxLength: 60, pattern: '[a-zA-Z0-9_.-]{3,60}' }} helperText={transl('security.username_help')} />}
      <TextField required label={transl('security.new_password')} type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} helperText={transl('security.password_help')} error={Boolean(password) && !validPassword(password)} />
      <TextField required label={transl('security.confirm_password')} type="password" autoComplete="new-password" value={confirm} onChange={event => setConfirm(event.target.value)} error={Boolean(confirm) && confirm !== password} />
      <Button type="submit" variant="contained" disabled={busy || !validPassword(password) || password !== confirm || (invitation && !validUsername(username))}>{busy ? transl('admin_console.working') : invitation ? transl('security.create_trainer') : transl('security.set_password')}</Button>
    </Stack>}
    {!invitation && !done && <Button component={Link} to={PATH.AUTH.FORGOT_PASSWORD}>{transl('security.request_new_reset')}</Button>}
    {!done && <Button component={Link} to={PATH.AUTH.LOG_IN}>{transl('security.back_signin')}</Button>}
  </Stack></CardContent></Card>
}
