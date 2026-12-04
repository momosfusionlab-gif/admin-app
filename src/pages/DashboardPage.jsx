import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconAlertCircle,
  IconBellRinging,
  IconCheck,
  IconRefresh,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { fetchAllOrders, updateOrderStatus } from '../services/orderService';
import { fetchAllProducts } from '../services/productService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
} from '../utils/formatters';

function StatCard({ label, value, color = 'dark' }) {
  return (
    <Paper withBorder p="md" radius="md" bg="white">
      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
        {label}
      </Text>
      <Text fz={28} fw={800} c={color} mt={4}>
        {value}
      </Text>
    </Paper>
  );
}

export default function DashboardPage() {
  const { newOrderSignal, refreshPendingCount } = useOutletContext() || {};
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ordersData, productsData] = await Promise.all([
        fetchAllOrders(),
        fetchAllProducts(),
      ]);
      setOrders(ordersData);
      setProducts(productsData);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
  }, [loadDashboard, newOrderSignal]);

  const stats = useMemo(() => {
    const countStatus = (target) =>
      orders.filter(
        (o) => String(o.status || '').toLowerCase() === target.toLowerCase()
      ).length;

    return {
      totalOrders: orders.length,
      pending: countStatus('Pending'),
      confirmed: countStatus('Confirmed'),
      preparing: countStatus('Preparing'),
      ready: countStatus('Ready'),
      completed: countStatus('Completed'),
      totalProducts: products.length,
      availableProducts: products.filter(
        (p) => p.is_available && Number(p.stock_quantity) > 0
      ).length,
    };
  }, [orders, products]);

  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (o) => String(o.status || '').toLowerCase() === 'pending'
      ),
    [orders]
  );

  const recentOrders = useMemo(() => orders.slice(0, 8), [orders]);

  const handleQuickConfirm = async (orderId) => {
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, 'Confirmed');
      notifications.show({
        title: 'Order Confirmed',
        message: 'Order moved to Confirmed status.',
        color: 'teal',
      });
      await loadDashboard();
      refreshPendingCount?.();
    } catch (err) {
      notifications.show({
        title: 'Update failed',
        message: err.message || 'Could not update order status.',
        color: 'red',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <div>
          <Title order={2}>Dashboard</Title>
          <Text size="sm" c="dimmed">
            Live overview of takeaway orders and menu inventory
          </Text>
        </div>
        <Button
          variant="light"
          color="indigo"
          size="xs"
          leftSection={<IconRefresh size={14} />}
          onClick={loadDashboard}
        >
          Refresh
        </Button>
      </Group>

      {errorMsg && (
        <Alert
          color="red"
          variant="light"
          icon={<IconAlertCircle size={16} />}
        >
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} height={90} radius="md" />
          ))}
        </SimpleGrid>
      ) : (
        <>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
            <StatCard label="Total Orders" value={stats.totalOrders} />
            <StatCard label="Pending" value={stats.pending} color="yellow.7" />
            <StatCard label="Confirmed" value={stats.confirmed} color="blue.7" />
            <StatCard label="Preparing" value={stats.preparing} color="orange.7" />
            <StatCard label="Ready" value={stats.ready} color="teal.7" />
            <StatCard label="Completed" value={stats.completed} color="green.7" />
            <StatCard label="Total Products" value={stats.totalProducts} />
            <StatCard
              label="Available Products"
              value={stats.availableProducts}
              color="indigo.7"
            />
          </SimpleGrid>

          {/* New Incoming Orders */}
          <Paper withBorder p="md" radius="md" bg="white">
            <Group justify="space-between" mb="sm">
              <Group gap="xs">
                <IconBellRinging size={18} color="#f08c00" />
                <Title order={4}>New Incoming Orders (Pending)</Title>
                <Badge color="yellow" variant="filled">
                  {pendingOrders.length}
                </Badge>
              </Group>
              <Button component={Link} to="/orders" variant="subtle" size="xs">
                View All Orders
              </Button>
            </Group>

            {pendingOrders.length === 0 ? (
              <Text size="sm" c="dimmed">
                No pending orders right now.
              </Text>
            ) : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Order #</Table.Th>
                    <Table.Th>Customer</Table.Th>
                    <Table.Th>Placed</Table.Th>
                    <Table.Th ta="right">Total</Table.Th>
                    <Table.Th ta="right">Actions</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {pendingOrders.map((order) => {
                    const customerName =
                      order.customer_details?.first_name || 'Customer';

                    return (
                      <Table.Tr key={order.id}>
                        <Table.Td fw={700}>
                          #{order.order_number || order.id.slice(0, 8)}
                        </Table.Td>
                        <Table.Td>{customerName || 'Customer'}</Table.Td>
                        <Table.Td>{formatDateTime(order.created_at)}</Table.Td>
                        <Table.Td ta="right" fw={600}>
                          {formatCurrency(order.total_amount)}
                        </Table.Td>
                        <Table.Td ta="right">
                          <Group gap="xs" justify="flex-end">
                            <Button
                              size="xs"
                              color="teal"
                              leftSection={<IconCheck size={14} />}
                              loading={updatingId === order.id}
                              onClick={() => handleQuickConfirm(order.id)}
                            >
                              Confirm
                            </Button>
                            <Button
                              component={Link}
                              to={`/orders/${order.id}`}
                              size="xs"
                              variant="light"
                            >
                              Details
                            </Button>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            )}
          </Paper>

          {/* Recent Orders */}
          <Paper withBorder p="md" radius="md" bg="white">
            <Title order={4} mb="sm">
              Recent Orders
            </Title>
            {recentOrders.length === 0 ? (
              <Text size="sm" c="dimmed">
                No orders placed yet.
              </Text>
            ) : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Order #</Table.Th>
                    <Table.Th>Customer</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Date</Table.Th>
                    <Table.Th ta="right">Total</Table.Th>
                    <Table.Th ta="right">View</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {recentOrders.map((order) => {
                    const meta = getOrderStatusMeta(order.status);
                    const customerName =
                      order.customer_details?.first_name || 'Customer';

                    return (
                      <Table.Tr key={order.id}>
                        <Table.Td fw={600}>
                          #{order.order_number || order.id.slice(0, 8)}
                        </Table.Td>
                        <Table.Td>{customerName || 'Customer'}</Table.Td>
                        <Table.Td>
                          <Badge color={meta.color} variant="light">
                            {meta.label}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{formatDateTime(order.created_at)}</Table.Td>
                        <Table.Td ta="right" fw={600}>
                          {formatCurrency(order.total_amount)}
                        </Table.Td>
                        <Table.Td ta="right">
                          <Button
                            component={Link}
                            to={`/orders/${order.id}`}
                            size="xs"
                            variant="subtle"
                          >
                            Open
                          </Button>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            )}
          </Paper>
        </>
      )}
    </Stack>
  );
}
