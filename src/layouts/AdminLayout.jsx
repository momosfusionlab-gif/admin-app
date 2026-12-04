import {
  ActionIcon,
  AppShell,
  Badge,
  Box,
  Burger,
  Button,
  Group,
  Indicator,
  NavLink,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconBell,
  IconCategory,
  IconChefHat,
  IconDashboard,
  IconLogout,
  IconPackage,
  IconReceipt,
  IconUsers,
} from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

export default function AdminLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const { user, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [pendingCount, setPendingCount] = useState(0);
  const [newOrderSignal, setNewOrderSignal] = useState(0);

  const fetchPendingCount = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { count, error } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .ilike('status', 'pending');

    if (!error && typeof count === 'number') {
      setPendingCount(count);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchPendingCount());
  }, [fetchPendingCount]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('admin-orders-notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const orderNum =
            payload.new?.order_number || payload.new?.id?.slice(0, 8) || 'New';
          notifications.show({
            title: 'New Takeaway Order!',
            message: `Order #${orderNum} has just been placed.`,
            color: 'indigo',
            autoClose: 6000,
          });
          setNewOrderSignal((prev) => prev + 1);
          fetchPendingCount();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        () => {
          setNewOrderSignal((prev) => prev + 1);
          fetchPendingCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPendingCount]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <AppShell
      header={{ height: 64 }}
      navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header bg="white" withBorder>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Group gap="xs">
              <Box
                bg="indigo.6"
                c="white"
                p={6}
                style={{ borderRadius: 8, display: 'flex' }}
              >
                <IconChefHat size={20} />
              </Box>
              <div>
                <Text fw={800} size="md" lh={1.1}>
                  FusionLabsMomos Admin
                </Text>
                <Text size="10px" c="dimmed" fw={600} tt="uppercase">
                  Operations Portal
                </Text>
              </div>
            </Group>
          </Group>

          <Group gap="sm">
            <Tooltip
              label={
                pendingCount > 0
                  ? `${pendingCount} pending order(s)`
                  : 'No pending orders'
              }
            >
              <Indicator
                inline
                label={pendingCount}
                size={18}
                color="red"
                disabled={pendingCount === 0}
              >
                <ActionIcon
                  variant="light"
                  color={pendingCount > 0 ? 'indigo' : 'gray'}
                  size="lg"
                  onClick={() => navigate('/orders')}
                  aria-label="Pending orders notification"
                >
                  <IconBell size={18} />
                </ActionIcon>
              </Indicator>
            </Tooltip>

            <Text size="xs" c="dimmed" visibleFrom="md">
              {user?.email}
            </Text>

            <Button
              variant="light"
              color="red"
              size="xs"
              leftSection={<IconLogout size={15} />}
              onClick={handleLogout}
            >
              Logout
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm" bg="white" withBorder>
        <Stack gap={4}>
          <NavLink
            component={Link}
            to="/"
            label="Dashboard"
            leftSection={<IconDashboard size={18} />}
            active={location.pathname === '/'}
            onClick={close}
          />
          <NavLink
            component={Link}
            to="/orders"
            label="Orders"
            leftSection={<IconReceipt size={18} />}
            rightSection={
              pendingCount > 0 ? (
                <Badge size="xs" color="red" variant="filled" circle>
                  {pendingCount}
                </Badge>
              ) : null
            }
            active={location.pathname.startsWith('/orders')}
            onClick={close}
          />
          <NavLink
            component={Link}
            to="/products"
            label="Products"
            leftSection={<IconPackage size={18} />}
            active={location.pathname.startsWith('/products')}
            onClick={close}
          />
          <NavLink
            component={Link}
            to="/categories"
            label="Categories"
            leftSection={<IconCategory size={18} />}
            active={location.pathname.startsWith('/categories')}
            onClick={close}
          />
          <NavLink
            component={Link}
            to="/customers"
            label="Customers"
            leftSection={<IconUsers size={18} />}
            active={location.pathname.startsWith('/customers')}
            onClick={close}
          />
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet context={{ newOrderSignal, refreshPendingCount: fetchPendingCount }} />
      </AppShell.Main>
    </AppShell>
  );
}
