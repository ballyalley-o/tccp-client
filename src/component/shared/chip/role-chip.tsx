import type { UserRole } from 'types'
import { Chip } from '@mui/material'
import { designTokens } from 'design/token'
import { roleLabel } from 'lib/admin/labels'

export const RoleChip = ({ userRole }: { userRole: UserRole | undefined }) => {
    const roleColor = userRole ? designTokens.color.role[userRole] : designTokens.color.neutral.surface
    return <Chip label={roleLabel(userRole || 'guest')} size={'small'} variant={'filled'} sx={{ backgroundColor: roleColor }} />
}
