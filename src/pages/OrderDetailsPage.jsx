import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Image,
  Modal,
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
  IconArrowLeft,
  IconX,
} from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { fetchOrderById, updateOrderStatus } from '../services/orderService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
  ORDER_STATUSES,
} from '../utils/formatters';

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { newOrderSignal, refreshPendingCount } = useOutletContext() || {};
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchOrderById(id);
      setOrder(data);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(() => loadOrder());
  }, [loadOrder, newOrderSignal]);

  const handleStatusUpdate = async (nextStatus) => {
    setUpdating(true);
    try {
      const updated = await updateOrderStatus(id, nextStatus);
      setOrder(updated);
      refreshPendingCount?.();
      notifications.show({
        title: 'Status Updated',
        message: `Order status updated to ${nextStatus}.`,
        color: 'teal',
      });
    } catch (err) {
      notifications.show({
        title: 'Update Failed',
        message: err.message || 'Could not update status.',
        color: 'red',
      });
    } finally {
      setUpdating(false);
      setCancelModalOpen(false);
    }
  };

  if (loading) {
    return <Skeleton height={380} radius="md" />;
  }

  if (errorMsg || !order) {
    return (
      <Stack gap="md">
        <Button
          component={Link}
          to="/orders"
          variant="subtle"
          leftSection={<IconArrowLeft size={16} />}
          w="fit-content"
        >
          Back to Orders
        </Button>
        <Alert color="red" variant="light" icon={<IconAlertCircle size={16} />}>
          {errorMsg || 'Order not found.'}
        </Alert>
      </Stack>
    );
  }

  const meta = getOrderStatusMeta(order.status);
  const customerName = order.customer_details
    ? `${order.customer_details.first_name || ''} ${
        order.customer_details.last_name || ''
      }`.trim()
    : 'Customer';
  const flowStatuses = ORDER_STATUSES.filter((s) => s !== 'Cancelled');

  return (
    <Stack gap="lg">
      <Group justify="space-between" wrap="wrap">
        <Button
          component={Link}
          to="/orders"
          variant="subtle"
          color="dark"
          leftSection={<IconArrowLeft size={16} />}
        >
          Back to Orders
        </Button>
        <Badge color={meta.color} size="lg" variant="light">
          {meta.label}
        </Badge>
      </Group>

      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
        <Paper withBorder p="md" radius="md" bg="white" style={{ gridColumn: 'span 2' }}>
          <Group justify="space-between" mb="md">
            <div>
              <Title order={3}>
                Order #{order.order_number || order.id.slice(0, 8)}
              </Title>
              <Text size="sm" c="dimmed">
                Placed {formatDateTime(order.created_at)}
              </Text>
            </div>
            <Text fw={800} size="xl" c="indigo.7">
              {formatCurrency(order.total_amount)}
            </Text>
          </Group>

          <Divider mb="md" />

          <Title order={5} mb="sm">
            Ordered Items
          </Title>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Product</Table.Th>
                <Table.Th ta="center">Qty</Table.Th>
                <Table.Th ta="right">Unit Price</Table.Th>
                <Table.Th ta="right">Subtotal</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(order.order_items || []).map((item) => {
                const unitPrice =
                  item.unit_price ?? item.price ?? item.products?.price ?? 0;
                const lineTotal =
                  item.subtotal ??
                  item.total_price ??
                  Number(unitPrice) * item.quantity;
                const isSelected = selectedItem?.id === item.id;

                return (
                  <Table.Tr
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    bg={isSelected ? 'indigo.0' : undefined}
                    style={{ cursor: 'pointer' }}
                  >
                    <Table.Td fw={600}>
                      <Group gap="sm" wrap="nowrap">
                        <Avatar
                          src={item.products?.image_url}
                          radius="md"
                          size="md"
                          color="indigo"
                        >
                          🥟
                        </Avatar>
                        <Text fw={600} size="sm">
                          {item.products?.name || item.product_name || 'Item'}
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td ta="center">{item.quantity}</Table.Td>
                    <Table.Td ta="right">{formatCurrency(unitPrice)}</Table.Td>
                    <Table.Td ta="right" fw={600}>
                      {formatCurrency(lineTotal)}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>

          {order.pickup_notes && (
            <>
              <Divider my="md" />
              <Text fw={600} size="sm">
                Pickup Notes
              </Text>
              <Text size="sm" c="dimmed" mt={4}>
                {order.pickup_notes}
              </Text>
            </>
          )}
        </Paper>

        <Stack gap="md">
          <Paper withBorder p="md" radius="md" bg="white">
            <Title order={5} mb="xs">
              Customer Details
            </Title>
            <Text fw={600}>{customerName || 'Customer'}</Text>
            <Text size="sm" c="dimmed">
              Phone: {order.customer_details?.phone_number || '—'}
            </Text>
          </Paper>

          <Paper withBorder p="md" radius="md" bg="white">
            <Title order={5} mb="sm">
              Update Order Status
            </Title>
            <Stack gap="xs">
              {flowStatuses.map((st) => {
                const isCurrent =
                  String(order.status || '').toLowerCase() === st.toLowerCase();
                return (
                  <Button
                    key={st}
                    variant={isCurrent ? 'filled' : 'light'}
                    color={isCurrent ? 'indigo' : 'gray'}
                    disabled={updating || isCurrent}
                    onClick={() => handleStatusUpdate(st)}
                    fullWidth
                  >
                    {st}
                  </Button>
                );
              })}

              <Divider my="xs" />

              <Button
                color="red"
                variant="light"
                leftSection={<IconX size={16} />}
                disabled={
                  updating ||
                  String(order.status || '').toLowerCase() === 'cancelled' ||
                  String(order.status || '').toLowerCase() === 'completed'
                }
                onClick={() => setCancelModalOpen(true)}
                fullWidth
              >
                Cancel Order
              </Button>
            </Stack>
          </Paper>
        </Stack>
      </SimpleGrid>

      <Modal
        opened={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={
          selectedItem?.products?.name ||
          selectedItem?.product_name ||
          'Selected Item'
        }
        centered
        size="md"
      >
        {selectedItem && (
          <Stack gap="md">
            <Box pos="relative">
              <Image
                src={selectedItem.products?.image_url}
                fallbackSrc={
                  'data:image/svg+xml;utf8,' +
                  encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#edf2ff"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="48">🥟</text></svg>'
                  )
                }
                height={240}
                radius="md"
                fit="cover"
                alt={
                  selectedItem.products?.name ||
                  selectedItem.product_name ||
                  'Momo item'
                }
                style={{ border: '3px solid #4c6ef5' }}
              />
              <Badge
                color="indigo"
                variant="filled"
                size="xl"
                radius="md"
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                }}
              >
                Qty: {selectedItem.quantity}
              </Badge>
            </Box>

            <Paper withBorder p="md" radius="md" bg="indigo.0">
              <Group justify="space-between" align="center">
                <div>
                  <Text fw={700} size="lg">
                    {selectedItem.products?.name ||
                      selectedItem.product_name ||
                      'Item'}
                  </Text>
                  <Text size="sm" c="dimmed">
                    Unit Price:{' '}
                    {formatCurrency(
                      selectedItem.unit_price ??
                        selectedItem.price ??
                        selectedItem.products?.price ??
                        0
                    )}
                  </Text>
                </div>
                <Stack gap={2} align="flex-end">
                  <Text size="xs" tt="uppercase" fw={700} c="indigo.8">
                    Quantity
                  </Text>
                  <Text fz={28} fw={800} c="indigo.7" lh={1}>
                    ×{selectedItem.quantity}
                  </Text>
                </Stack>
              </Group>
            </Paper>
          </Stack>
        )}
      </Modal>

      <Modal
        opened={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel Takeaway Order"
        size="sm"
      >
        <Text size="sm">
          Are you sure you want to cancel Order #
          {order.order_number || order.id.slice(0, 8)}?
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setCancelModalOpen(false)}>
            Keep Order
          </Button>
          <Button
            color="red"
            loading={updating}
            onClick={() => handleStatusUpdate('Cancelled')}
          >
            Confirm Cancel
          </Button>
        </Group>
      </Modal>
    </Stack>
  );
}
