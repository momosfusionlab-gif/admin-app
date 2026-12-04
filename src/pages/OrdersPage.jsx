import {
  Alert,
  Button,
  Group,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconAlertCircle,
  IconEye,
  IconRefresh,
  IconSearch,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { fetchAllOrders, updateOrderStatus } from '../services/orderService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
  ORDER_STATUSES,
} from '../utils/formatters';

export default function OrdersPage() {
  const { newOrderSignal, refreshPendingCount } = useOutletContext() || {};
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAllOrders();
      setOrders(data);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadOrders());
  }, [loadOrders, newOrderSignal]);

  const handleStatusChange = async (orderId, nextStatus) => {
    if (!nextStatus) return;
    setUpdatingId(orderId);
    try {
      const updated = await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );
      refreshPendingCount?.();
      notifications.show({
        title: 'Status Updated',
        message: `Order status changed to ${nextStatus}.`,
        color: 'teal',
      });
    } catch (err) {
      notifications.show({
        title: 'Update Failed',
        message: err.message || 'Could not update order status.',
        color: 'red',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (
        statusFilter !== 'All' &&
        String(order.status || '').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (search.trim()) {
        const term = search.toLowerCase();
        const orderNum = String(order.order_number || order.id).toLowerCase();
        const customerName = `${order.customer_details?.first_name || ''} ${
          order.customer_details?.last_name || ''
        }`.toLowerCase();
        const phone = String(
          order.customer_details?.phone_number || ''
        ).toLowerCase();
        if (
          !orderNum.includes(term) &&
          !customerName.includes(term) &&
          !phone.includes(term)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" wrap="wrap">
        <div>
          <Title order={2}>Order Management</Title>
          <Text size="sm" c="dimmed">
            Review incoming takeaway orders and update preparation statuses
          </Text>
        </div>
        <Group gap="sm">
          <TextInput
            placeholder="Search order #, name, phone..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={{ base: '100%', sm: 260 }}
          />
          <Button
            variant="light"
            color="indigo"
            leftSection={<IconRefresh size={16} />}
            onClick={loadOrders}
          >
            Refresh
          </Button>
        </Group>
      </Group>

      <Tabs value={statusFilter} onChange={(v) => setStatusFilter(v || 'All')}>
        <Tabs.List>
          <Tabs.Tab value="All">All ({orders.length})</Tabs.Tab>
          {ORDER_STATUSES.map((st) => {
            const count = orders.filter(
              (o) => String(o.status || '').toLowerCase() === st.toLowerCase()
            ).length;
            return (
              <Tabs.Tab key={st} value={st}>
                {st} ({count})
              </Tabs.Tab>
            );
          })}
        </Tabs.List>
      </Tabs>

      {errorMsg && (
        <Alert
          color="red"
          variant="light"
          icon={<IconAlertCircle size={16} />}
        >
          {errorMsg}
        </Alert>
      )}

      <Paper withBorder radius="md" bg="white" style={{ overflowX: 'auto' }}>
        {loading ? (
          <Stack p="md" gap="sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Stack>
        ) : filteredOrders.length === 0 ? (
          <Text p="xl" ta="center" c="dimmed">
            No orders found for the current filter.
          </Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Order #</Table.Th>
                <Table.Th>Customer</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Items</Table.Th>
                <Table.Th>Pickup Notes</Table.Th>
                <Table.Th ta="right">Total</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredOrders.map((order) => {
                const meta = getOrderStatusMeta(order.status);
                const customerName =
                  order.customer_details?.first_name || 'Customer';
                const phone = order.customer_details?.phone_number || '—';
                const items = order.order_items || [];
                const itemSummary = items
                  .map(
                    (i) =>
                      `${i.quantity}x ${
                        i.products?.name || i.product_name || 'Item'
                      }`
                  )
                  .join(', ');

                return (
                  <Table.Tr
                    key={order.id}
                    bg={
                      String(order.status || '').toLowerCase() === 'pending'
                        ? 'yellow.0'
                        : undefined
                    }
                  >
                    <Table.Td fw={700}>
                      #{order.order_number || order.id.slice(0, 8)}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {customerName || 'Customer'}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {phone}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs">{formatDateTime(order.created_at)}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" lineClamp={2} maw={220}>
                        {itemSummary || '—'}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed" lineClamp={2} maw={160}>
                        {order.pickup_notes || '—'}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right" fw={700}>
                      {formatCurrency(order.total_amount)}
                    </Table.Td>
                    <Table.Td>
                      <Select
                        size="xs"
                        w={140}
                        data={ORDER_STATUSES}
                        value={meta.label}
                        disabled={updatingId === order.id}
                        onChange={(val) => handleStatusChange(order.id, val)}
                      />
                    </Table.Td>
                    <Table.Td ta="right">
                      <Button
                        component={Link}
                        to={`/orders/${order.id}`}
                        size="xs"
                        variant="light"
                        leftSection={<IconEye size={14} />}
                      >
                        Details
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        )}
      </Paper>
    </Stack>
  );
}
