import { Box, Chip, type ChipProps } from '@mui/material'
import { alpha } from '@mui/material/styles'

const colors: Record<string, ChipProps['color']> = {
  active: 'success', accepted: 'success', sent: 'success',
  pending: 'info', pending_deletion: 'warning', suspended: 'warning', expired: 'warning',
  failed: 'error', deleted: 'error', archived: 'default', revoked: 'default'
}
export default function AdminStatusChip({ status }: { status: string }) {
  const color = colors[status] || 'default'
  const label = status.replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase())
  return <Chip
    size="small"
    color={color}
    variant="outlined"
    label={<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
      <Box component="span" aria-hidden="true" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor', flexShrink: 0 }} />
      {label}
    </Box>}
    sx={theme => {
      const tone = color === 'default' ? theme.palette.text.secondary : theme.palette[color][theme.palette.mode === 'dark' ? 'light' : 'dark']
      return { fontWeight: 600, height: 26, borderRadius: 1.5, color: tone, bgcolor: alpha(tone, 0.08), borderColor: alpha(tone, 0.2), '& .MuiChip-label': { px: 1 } }
    }}
  />
}
