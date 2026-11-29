import { TableContainer } from '@mui/material'
import { alpha, styled } from '@mui/material/styles'

const AdminTableContainer = styled(TableContainer)(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius * 2,
  overflowX: 'auto',
  '& .MuiTable-root': { minWidth: 760 },
  '& .MuiTableHead-root .MuiTableCell-root': {
    backgroundColor: alpha(theme.palette.primary.main, 0.04),
    color: theme.palette.text.secondary,
    fontWeight: 700,
    fontSize: '0.75rem',
    whiteSpace: 'nowrap',
    py: 1.75
  },
  '& .MuiTableBody-root .MuiTableCell-root': { py: 2, verticalAlign: 'middle' },
  '& .MuiTableBody-root .MuiTableRow-root': {
    transition: theme.transitions.create('background-color', { duration: theme.transitions.duration.shortest }),
    '&:hover': { backgroundColor: theme.palette.action.hover },
    '&:last-child .MuiTableCell-root': { borderBottom: 0 }
  },
  '& .MuiTableCell-root:first-of-type': { pl: 2.5 },
  '& .MuiTableCell-root:last-child': { pr: 2.5 },
  '& .MuiButton-sizeSmall': { textTransform: 'none', whiteSpace: 'nowrap' }
}))
export default AdminTableContainer
