import {
  Alert,
  Box,
  Button,
  Center,
  Container,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconAlertCircle, IconShieldLock } from '@tabler/icons-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { signInAdmin } from '../services/adminAuthService';
import { validateEmail, validateRequired } from '../utils/validators';

export default function AdminLoginPage() {
  const { isAdminAuthenticated, authError } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: validateEmail,
      password: (v) => validateRequired(v, 'Password'),
    },
  });

  if (isAdminAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (values) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInAdmin(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Administrator sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const displayError = errorMsg || authError;

  return (
    <Center mih="100vh" bg="gray.1" p="md">
      <Container size={420} w="100%">
        <Paper withBorder shadow="md" p="xl" radius="md" bg="white">
          <Stack align="center" gap="xs" mb="lg">
            <Box
              bg="indigo.6"
              c="white"
              p={10}
              style={{ borderRadius: 12, display: 'flex' }}
            >
              <IconShieldLock size={28} />
            </Box>
            <Title order={2}>Admin Portal</Title>
            <Text size="sm" c="dimmed" ta="center">
              Authorized FusionLabsMomos administrators only
            </Text>
          </Stack>

          {displayError && (
            <Alert
              color="red"
              variant="light"
              mb="md"
              icon={<IconAlertCircle size={16} />}
            >
              {displayError}
            </Alert>
          )}

          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="sm">
              <TextInput
                label="Admin Email"
                placeholder="admin@fusionlabsmomos.com"
                required
                {...form.getInputProps('email')}
              />
              <PasswordInput
                label="Password"
                placeholder="Enter your password"
                required
                {...form.getInputProps('password')}
              />
              <Button
                type="submit"
                color="indigo"
                fullWidth
                mt="xs"
                loading={loading}
              >
                Sign In to Dashboard
              </Button>
            </Stack>
          </form>
        </Paper>
      </Container>
    </Center>
  );
}
