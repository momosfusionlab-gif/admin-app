import {
  Alert,
  Badge,
  Button,
  Code,
  Group,
  Modal,
  Paper,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconEye,
  IconRefresh,
  IconSearch,
  IconUser,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAllCustomersWithOrders } from '../services/customerService';
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
} from '../utils/formatters';

const RLS_POLICY_SNIPPET = `CREATE POLICY "Admins can view all customer details"
ON public.customer_details
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE admin_users.user_id = auth.uid()
  )
);`;

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [hasRlsGap, setHasRlsGap] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await fetchAllCustomersWithOrders();
      setCustomers(result.customers);
      setHasRlsGap(result.hasRlsGap);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCustomers());
  }, [loadCustomers]);

  const filteredCustomers = useMemo(() => {
    if (!search.trim()) return customers;
    const term = search.toLowerCase();
    return customers.filter((c) => {
      const first = String(c.first_name || '').toLowerCase();
      const last = String(c.last_name || '').toLowerCase();
      const phone = String(c.phone_number || '').toLowerCase();
      return (
        first.includes(term) || last.includes(term) || phone.includes(term)
      );
    });
  }, [customers, search]);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" wrap="wrap">
        <div>
          <Title order={2}>Customers</Title>
          <Text size="sm" c="dimmed">
            View registered customers and their takeaway order history
          </Text>
        </div>
        <Group gap="sm">
          <TextInput
            placeholder="Search first name, last name, phone..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={{ base: '100%', sm: 280 }}
          />
          <Button
            variant="light"
            color="indigo"
            leftSection={<IconRefresh size={16} />}
            onClick={loadCustomers}
          >
            Refresh
          </Button>
        </Group>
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

      {hasRlsGap && (
        <Alert
          color="yellow"
          variant="light"
          title="Customer details hidden by Supabase RLS"
          icon={<IconAlertCircle size={18} />}
        >
          <Text size="sm" mb="xs">
            Orders exist in the database, but <code>customer_details</code>{' '}
            returned 0 rows for the admin account. Add a SELECT RLS policy on{' '}
            <code>public.customer_details</code> for admins in your Supabase SQL
            Editor so customer first names and phone numbers appear:
          </Text>
          <Code block>{RLS_POLICY_SNIPPET}</Code>
        </Alert>
      )}

      <Paper withBorder radius="md" bg="white" style={{ overflowX: 'auto' }}>
        {loading ? (
          <Stack p="md" gap="sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Stack>
        ) : filteredCustomers.length === 0 ? (
          <Text p="xl" ta="center" c="dimmed">
            No customers found.
          </Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>First Name</Table.Th>
                <Table.Th>Last Name</Table.Th>
                <Table.Th>Phone Number</Table.Th>
                <Table.Th ta="center">Total Orders</Table.Th>
                <Table.Th ta="right">Total Spent</Table.Th>
                <Table.Th>Joined</Table.Th>
                <Table.Th ta="right">Orders</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredCustomers.map((cust) => (
                <Table.Tr
                  key={cust.id}
                  onClick={() => setSelectedCustomer(cust)}
                  style={{ cursor: 'pointer' }}
                >
                  <Table.Td fw={700}>
                    <Group gap="xs">
                      <IconUser size={16} color="#4c6ef5" />
                      <span>{cust.first_name || '—'}</span>
                    </Group>
                  </Table.Td>
                  <Table.Td>{cust.last_name || '—'}</Table.Td>
                  <Table.Td>{cust.phone_number || '—'}</Table.Td>
                  <Table.Td ta="center">
                    <Badge color="indigo" variant="light">
                      {cust.orderCount}
                    </Badge>
                  </Table.Td>
                  <Table.Td ta="right" fw={700}>
                    {formatCurrency(cust.totalSpent)}
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">{formatDateTime(cust.created_at)}</Text>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Button
                      size="xs"
                      variant="light"
                      leftSection={<IconEye size={14} />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCustomer(cust);
                      }}
                    >
                      View Orders
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Paper>

      <Modal
        opened={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={
          selectedCustomer
            ? `${selectedCustomer.first_name || 'Customer'}'s Orders`
            : 'Customer Orders'
        }
        size="lg"
      >
        {selectedCustomer && (
          <Stack gap="md">
            <Paper withBorder p="sm" radius="md" bg="gray.0">
              <Group justify="space-between" wrap="wrap">
                <div>
                  <Text fw={700}>
                    {selectedCustomer.first_name} {selectedCustomer.last_name}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Phone: {selectedCustomer.phone_number || '—'}
                  </Text>
                </div>
                <Group gap="md">
                  <Badge color="indigo" variant="light" size="md">
                    {selectedCustomer.orderCount} Order(s)
                  </Badge>
                  <Text fw={800} c="indigo.7">
                    {formatCurrency(selectedCustomer.totalSpent)}
                  </Text>
                </Group>
              </Group>
            </Paper>

            {selectedCustomer.orders.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="md">
                This customer has not placed any orders yet.
              </Text>
            ) : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Order #</Table.Th>
                    <Table.Th>Date</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th ta="right">Total</Table.Th>
                    <Table.Th ta="right">Open</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {selectedCustomer.orders.map((order) => {
                    const meta = getOrderStatusMeta(order.status);
                    return (
                      <Table.Tr key={order.id}>
                        <Table.Td fw={700}>
                          #{order.order_number || order.id.slice(0, 8)}
                        </Table.Td>
                        <Table.Td>
                          <Text size="xs">
                            {formatDateTime(order.created_at)}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge color={meta.color} variant="light">
                            {meta.label}
                          </Badge>
                        </Table.Td>
                        <Table.Td ta="right" fw={600}>
                          {formatCurrency(order.total_amount)}
                        </Table.Td>
                        <Table.Td ta="right">
                          <Button
                            component={Link}
                            to={`/orders/${order.id}`}
                            size="xs"
                            variant="subtle"
                            onClick={() => setSelectedCustomer(null)}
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
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
