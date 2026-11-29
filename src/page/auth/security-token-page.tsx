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
    <Typography variant="h4">{invitation ? 'Accept trainer invitation' : 'Reset your password'}</Typography>
    {done ? <><Alert severity="success">{invitation ? 'Your trainer account is ready.' : 'Your password has been changed.'} Sign in to continue.</Alert><Button component={Link} to={PATH.AUTH.LOG_IN} variant="contained">Sign in</Button></> : !token ? <Alert severity="warning">This link is missing or invalid. {invitation ? 'Ask your administrator to send a new invitation.' : 'Request a new password reset below.'}</Alert> : <Stack component="form" spacing={2} onSubmit={event => void submit(event)}>
      {error && <Alert severity="error">{error} {invitation ? 'If the invitation has expired or was replaced, ask for a new one.' : 'If the link has expired or was already used, request a new reset.'}</Alert>}
      {invitation && <TextField required autoComplete="username" label="Choose a username" value={username} onChange={event => setUsername(event.target.value)} inputProps={{ minLength: 3, maxLength: 60, pattern: '[a-zA-Z0-9_.-]{3,60}' }} helperText="3–60 letters, numbers, underscores, dots or hyphens." />}
      <TextField required label="New password" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} helperText="At least 12 characters, at most 72 UTF-8 bytes." error={Boolean(password) && !validPassword(password)} />
      <TextField required label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={event => setConfirm(event.target.value)} error={Boolean(confirm) && confirm !== password} />
      <Button type="submit" variant="contained" disabled={busy || !validPassword(password) || password !== confirm || (invitation && !validUsername(username))}>{busy ? 'Working…' : invitation ? 'Create trainer account' : 'Set new password'}</Button>
    </Stack>}
    {!invitation && !done && <Button component={Link} to={PATH.AUTH.FORGOT_PASSWORD}>Request a new reset link</Button>}
    {!done && <Button component={Link} to={PATH.AUTH.LOG_IN}>Back to sign in</Button>}
  </Stack></CardContent></Card>
}
