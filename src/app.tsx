import { useEffect } from 'react'
import { useAppDispatch } from 'app/hook'
import { clearSession } from 'app/store/slice/auth/auth-slice'
import { ADMIN_SESSION_EXPIRED } from 'lib/admin/api'
import { fetchAccount } from 'app/store/slice'
import { RouterProvider } from 'react-router-dom'
import router from 'route'
import { CssBaseline } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { theme } from 'design/theme'
import { AppConnectionBanner } from 'component/app'

function App() {
  const dispatch = useAppDispatch()

  useEffect(() => {
    dispatch(fetchAccount())
    const expired = () => { dispatch(clearSession()) }
    window.addEventListener(ADMIN_SESSION_EXPIRED, expired)
    return () => window.removeEventListener(ADMIN_SESSION_EXPIRED, expired)
  }, [dispatch])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppConnectionBanner />
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}

export default App

