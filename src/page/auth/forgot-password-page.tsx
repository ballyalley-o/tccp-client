import { transl } from 'lib/tool'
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
    <Typography variant="h4">{transl('security.forgot')}</Typography>
    {done ? <Alert severity="success">{transl('security.forgot_done')}</Alert> : <Stack component="form" spacing={2} onSubmit={event => void submit(event)}>
      {error && <Alert severity="error">{error}</Alert>}<TextField required label={transl('admin_console.email')} type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} inputProps={{ maxLength: 254 }} />
      <Button type="submit" variant="contained" disabled={busy}>{busy ? transl('security.sending') : transl('security.request_reset')}</Button>
    </Stack>}
    <Button component={Link} to={PATH.AUTH.LOG_IN}>{transl('security.back_signin')}</Button>
  </Stack></CardContent></Card>
}
