import { useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { apiRequest } from 'lib/api'
import { errorMessage, mutation } from 'lib/admin/api'
import { PATH } from 'route/path'
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy) return
    setBusy(true); setError('')
    try { await apiRequest('/auth/forgot-password', { ...mutation({ email: email.trim().toLowerCase() }), retries: 0 }); setDone(true) }
    catch (error) { setError(errorMessage(error)) } finally { setBusy(false) }
  }
  return <Card sx={{ width: '100%', maxWidth: 520 }}><CardContent><Stack spacing={3}>
    <Typography variant="h4">Forgot password</Typography>
    {done ? <Alert severity="success">If this account is eligible, password reset instructions will be emailed. Check your inbox and spam folder.</Alert> : <Stack component="form" spacing={2} onSubmit={event => void submit(event)}>
      {error && <Alert severity="error">{error}</Alert>}<TextField required label="Email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} inputProps={{ maxLength: 254 }} />
      <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Sending…' : 'Request reset link'}</Button>
    </Stack>}
    <Button component={Link} to={PATH.AUTH.LOG_IN}>Back to sign in</Button>
  </Stack></CardContent></Card>
}
