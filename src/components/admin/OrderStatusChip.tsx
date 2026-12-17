import type { ReactElement } from 'react';
import Chip from '@mui/material/Chip';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { ORDER_STATUS_LABEL, type OrderStatus } from '../../lib/order';

/** Colores de estado reservados (warning / good / serious): siempre con icono + texto, nunca solos. */
export const ORDER_STATUS_STYLE: Record<OrderStatus, { color: string; icon: ReactElement }> = {
  pending: { color: '#fbb315', icon: <HourglassTopIcon fontSize="small" /> },
  completed: { color: '#0aac23', icon: <TaskAltIcon fontSize="small" /> },
  cancelled: { color: '#f18a59', icon: <CancelOutlinedIcon fontSize="small" /> },
};

export default function OrderStatusChip({ status }: { status: OrderStatus }) {
  const { color, icon } = ORDER_STATUS_STYLE[status];
  return (
    <Chip
      size="small"
      variant="outlined"
      icon={icon}
      label={ORDER_STATUS_LABEL[status]}
      sx={{ '& .MuiChip-icon': { color } }}
    />
  );
}
