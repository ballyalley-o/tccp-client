import { roleLabel } from 'lib/admin/labels'
import { canManage } from 'lib/admin/contracts'
import { Fragment, useState, type MouseEvent }                                           from 'react'
import type { User }                                                                     from 'types/model'
import { NAV }                                                                           from 'config/nav.config'
import { Link as RouterLink, useNavigate }                                               from 'react-router-dom'
import { Divider, IconButton, ListItemIcon, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material'
import { logout }                                                                        from 'app/store/slice/auth/auth-slice'
import { useAppDispatch }                                                                from 'app/hook'
import { PATH }                                                                          from 'route/path'
import { AppUserAvatar }                                                                 from 'component/app'
import { getUserRole }                                                                   from 'lib/tool/user-role'
import { formatText, transl }                                                            from 'lib/tool'

type AppAccountMenuProps = {
  user: User
}

const AppAccountMenu = ({ user }: AppAccountMenuProps) => {
  const dispatch                = useAppDispatch()
  const navigate                = useNavigate()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const open                    = Boolean(anchorEl)
  const displayName             = [user.firstname, user.lastname].filter(Boolean).join(' ') || user.username || user.email

  const handleOpen = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = async () => {
    handleClose()
    await dispatch(logout())
    navigate(PATH.ROOT)
  }

  const NAV_FILTERED = NAV.USER.filter(item => item.id === 'admin' ? canManage(user) : ['account', 'setting', 'log-out'].includes(item.id) || !item.role || item.role.includes(getUserRole(user))).map((item) => {
    if (item.id === 'log-out') {
      return { ...item, onClick: handleLogout }
    }
    return item
  })

  return (
    <Fragment>
      <Tooltip title={transl('account')}>
        <IconButton
          aria-controls={open ? 'account-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          aria-haspopup='true'
          aria-label={transl('admin_console.open_account_menu')}
          color={'inherit'}
          onClick={handleOpen}
        >
          <AppUserAvatar user={user} />
        </IconButton>
      </Tooltip>
      <Menu
        id={'account-menu'}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Stack spacing={0.25} sx={{ px: 2, py: 1.25, minWidth: 240 }}>
          <Typography variant={'subtitle2'}>{formatText(displayName, 'capitalize')}</Typography>
          <Typography variant={'caption'} color={'text.secondary'}>{user.email}</Typography>
          <Typography variant={'caption'} color={'text.secondary'}>{roleLabel(user.role)}</Typography>
        </Stack>
        <Divider />
        {NAV_FILTERED.map((_i) => {
          const Icon     = _i.icon
          const isLogout = _i.id === 'log-out'
          return (
            <MenuItem key={_i.id} component={!isLogout ? RouterLink : 'li'} to={_i.href} onClick={_i.onClick}>
              <ListItemIcon>{Icon && <Icon fontSize={'small'} />}</ListItemIcon>
              {transl(_i.label)}
            </MenuItem>
          )})}
      </Menu>
    </Fragment>
  )
}

export default AppAccountMenu

