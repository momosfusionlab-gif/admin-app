export const formatCurrency = (amount) => {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(num) ? 0 : num);
};

export const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled',
];

export const ORDER_STATUS_META = {
  Pending: { color: 'yellow', label: 'Pending' },
  Confirmed: { color: 'blue', label: 'Confirmed' },
  Preparing: { color: 'orange', label: 'Preparing' },
  Ready: { color: 'teal', label: 'Ready' },
  Completed: { color: 'green', label: 'Completed' },
  Cancelled: { color: 'red', label: 'Cancelled' },
};

export const getOrderStatusMeta = (status) => {
  if (!status) return { color: 'gray', label: 'Unknown' };
  const normalized =
    Object.keys(ORDER_STATUS_META).find(
      (key) => key.toLowerCase() === String(status).toLowerCase()
    ) || status;
  return ORDER_STATUS_META[normalized] || { color: 'gray', label: String(status) };
};
