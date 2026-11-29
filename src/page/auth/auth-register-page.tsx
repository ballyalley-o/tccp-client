import { useEffect } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clearAuthError, register } from 'app/store/slice'
import { useAppDispatch, useAppSelector } from 'app/hook'
import { PATH } from 'route/path'
import { registerSchema, registerUserDefaultValue, type RegisterFormValues } from 'lib/form'
import { Alert, Button, Card, CardContent, Stack } from '@mui/material'
import { FormPasswordField, FormTextField } from 'component/form'
import { AuthPanel, FormTitle } from 'design/styled'
import { transl } from 'lib/tool'
export default function RegisterPage() {
  const { status, error } = useAppSelector(state => state.auth)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const form = useForm<RegisterFormValues>({ defaultValues: registerUserDefaultValue(), resolver: zodResolver(registerSchema) })
  useEffect(() => { dispatch(clearAuthError()) }, [dispatch])
  const submit = form.handleSubmit(async values => {
    const result = await dispatch(register(values))
    if (register.fulfilled.match(result)) navigate('/')
  })
  return <AuthPanel wide><Card><CardContent><Stack component="form" spacing={3} onSubmit={submit}>
    <FormTitle variant="h1">{transl('create_account')}</FormTitle>
    <Alert severity="info">New accounts are registered as students. Trainers join through an administrator’s invitation.</Alert>
    {error && <Alert severity="error">{error}</Alert>}
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      <FormTextField control={form.control} name="firstname" label={transl('firstname')} required fullWidth />
      <FormTextField control={form.control} name="lastname" label={transl('lastname')} fullWidth />
    </Stack>
    <FormTextField control={form.control} name="username" label={transl('username')} required autoComplete="username" />
    <FormTextField control={form.control} name="email" label={transl('email')} required type="email" autoComplete="email" />
    <FormPasswordField control={form.control} name="password" label={transl('password')} required autoComplete="new-password" helperText="At least 12 characters, at most 72 UTF-8 bytes." />
    <Button type="submit" variant="contained" disabled={status === 'loading'}>{transl('create_account')}</Button>
    <Button component={RouterLink} to={PATH.AUTH.LOG_IN}>{transl('log_in_instead')}</Button>
  </Stack></CardContent></Card></AuthPanel>
}
