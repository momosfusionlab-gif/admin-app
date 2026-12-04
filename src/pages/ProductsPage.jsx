import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Button,
  FileInput,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  Skeleton,
  Stack,
  Switch,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconAlertCircle,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchAllCategories } from '../services/categoryService';
import {
  createProduct,
  deleteProduct,
  fetchAllProducts,
  toggleProductAvailability,
  updateProduct,
} from '../services/productService';
import { uploadImageToStorage } from '../services/storageService';
import { formatCurrency } from '../utils/formatters';
import {
  validateNonNegativeInteger,
  validatePositivePrice,
  validateRequired,
} from '../utils/validators';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpened, { open: openModal, close: closeModal }] =
    useDisclosure(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    initialValues: {
      category_id: '',
      name: '',
      description: '',
      image_url: '',
      price: 120,
      stock_quantity: 20,
      is_available: true,
    },
    validate: {
      category_id: (v) => validateRequired(v, 'Category'),
      name: (v) => validateRequired(v, 'Product name'),
      price: validatePositivePrice,
      stock_quantity: (v) => validateNonNegativeInteger(v, 'Stock quantity'),
    },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [prods, cats] = await Promise.all([
        fetchAllProducts(),
        fetchAllCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadData());
  }, [loadData]);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const term = search.toLowerCase();
        const matchName = p.name?.toLowerCase().includes(term);
        const matchDesc = p.description?.toLowerCase().includes(term);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [products, categoryFilter, search]);

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setImageFile(null);
    form.setValues({
      category_id: categories[0]?.id || '',
      name: '',
      description: '',
      image_url: '',
      price: 120,
      stock_quantity: 20,
      is_available: true,
    });
    openModal();
  };

  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    setImageFile(null);
    form.setValues({
      category_id: prod.category_id || '',
      name: prod.name || '',
      description: prod.description || '',
      image_url: prod.image_url || '',
      price: Number(prod.price ?? 0),
      stock_quantity: Number(prod.stock_quantity ?? 0),
      is_available: Boolean(prod.is_available),
    });
    openModal();
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      let imageUrl = values.image_url;
      if (imageFile) {
        imageUrl = await uploadImageToStorage(imageFile, 'products');
      }

      const payload = { ...values, image_url: imageUrl };
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        notifications.show({
          title: 'Product Updated',
          message: `${values.name} has been updated.`,
          color: 'teal',
        });
      } else {
        await createProduct(payload);
        notifications.show({
          title: 'Product Added',
          message: `${values.name} is now in the catalog.`,
          color: 'teal',
        });
      }
      closeModal();
      await loadData();
    } catch (err) {
      notifications.show({
        title: 'Save Failed',
        message: err.message || 'Could not save product.',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (prod) => {
    try {
      await toggleProductAvailability(prod.id, !prod.is_available);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === prod.id ? { ...p, is_available: !p.is_available } : p
        )
      );
    } catch (err) {
      notifications.show({
        title: 'Update Failed',
        message: err.message || 'Could not update availability.',
        color: 'red',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      notifications.show({
        title: 'Product Deleted',
        message: `${deleteTarget.name} was removed.`,
        color: 'teal',
      });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notifications.show({
        title: 'Cannot Delete Product',
        message:
          err.message ||
          'Products referenced by existing orders cannot be deleted. Disable availability instead.',
        color: 'red',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" wrap="wrap">
        <div>
          <Title order={2}>Products</Title>
          <Text size="sm" c="dimmed">
            Manage momo items, pricing, images, and stock quantities
          </Text>
        </div>
        <Button
          color="indigo"
          leftSection={<IconPlus size={16} />}
          onClick={handleOpenCreate}
          disabled={categories.length === 0}
        >
          Add Product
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

      <Group gap="sm">
        <TextInput
          placeholder="Search products..."
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          w={{ base: '100%', sm: 280 }}
        />
        <Select
          data={[
            { value: 'all', label: 'All Categories' },
            ...categoryOptions,
          ]}
          value={categoryFilter}
          onChange={(v) => setCategoryFilter(v || 'all')}
          w={{ base: '100%', sm: 220 }}
        />
      </Group>

      <Paper withBorder radius="md" bg="white" style={{ overflowX: 'auto' }}>
        {loading ? (
          <Stack p="md" gap="sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Stack>
        ) : filteredProducts.length === 0 ? (
          <Text p="xl" ta="center" c="dimmed">
            No products match your filters.
          </Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Product</Table.Th>
                <Table.Th>Category</Table.Th>
                <Table.Th ta="right">Price</Table.Th>
                <Table.Th ta="center">Stock</Table.Th>
                <Table.Th>Availability</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredProducts.map((prod) => (
                <Table.Tr key={prod.id}>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <Avatar src={prod.image_url} radius="md" color="indigo">
                        🥟
                      </Avatar>
                      <div>
                        <Text fw={600}>{prod.name}</Text>
                        <Text size="xs" c="dimmed" lineClamp={1} maw={240}>
                          {prod.description || '—'}
                        </Text>
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Badge variant="light" color="indigo">
                      {prod.categories?.name || 'Uncategorized'}
                    </Badge>
                  </Table.Td>
                  <Table.Td ta="right" fw={700}>
                    {formatCurrency(prod.price)}
                  </Table.Td>
                  <Table.Td ta="center">
                    <Badge
                      color={
                        Number(prod.stock_quantity) === 0
                          ? 'red'
                          : Number(prod.stock_quantity) <= 5
                          ? 'yellow'
                          : 'gray'
                      }
                      variant="light"
                    >
                      {prod.stock_quantity}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Switch
                      checked={Boolean(prod.is_available)}
                      onChange={() => handleToggleAvailable(prod)}
                      color="teal"
                      label={prod.is_available ? 'Enabled' : 'Disabled'}
                    />
                  </Table.Td>
                  <Table.Td ta="right">
                    <Group gap="xs" justify="flex-end">
                      <ActionIcon
                        variant="light"
                        color="indigo"
                        onClick={() => handleOpenEdit(prod)}
                        aria-label="Edit product"
                      >
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon
                        variant="light"
                        color="red"
                        onClick={() => setDeleteTarget(prod)}
                        aria-label="Delete product"
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Paper>

      {/* Add/Edit Modal */}
      <Modal
        opened={modalOpened}
        onClose={closeModal}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        size="md"
      >
        <form onSubmit={form.onSubmit(handleSave)}>
          <Stack gap="sm">
            <Select
              label="Category"
              data={categoryOptions}
              required
              {...form.getInputProps('category_id')}
            />
            <TextInput
              label="Product Name"
              placeholder="e.g., Classic Chicken Steamed Momos (8 pcs)"
              required
              {...form.getInputProps('name')}
            />
            <Textarea
              label="Description"
              placeholder="Short appetizing description..."
              minRows={2}
              {...form.getInputProps('description')}
            />
            <Group grow>
              <NumberInput
                label="Price (INR)"
                min={1}
                decimalScale={2}
                required
                {...form.getInputProps('price')}
              />
              <NumberInput
                label="Stock Quantity"
                min={0}
                allowDecimal={false}
                required
                {...form.getInputProps('stock_quantity')}
              />
            </Group>
            <FileInput
              label="Upload Product Image (Supabase Storage)"
              placeholder="Select image file"
              accept="image/*"
              leftSection={<IconUpload size={16} />}
              value={imageFile}
              onChange={setImageFile}
              clearable
            />
            <TextInput
              label="Or Image URL"
              placeholder="https://..."
              {...form.getInputProps('image_url')}
            />
            <Switch
              label="Available for ordering"
              color="teal"
              {...form.getInputProps('is_available', { type: 'checkbox' })}
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" color="indigo" loading={saving}>
                {editingProduct ? 'Save Changes' : 'Create Product'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        opened={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product"
        size="sm"
      >
        <Text size="sm">
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?
          If it has already been ordered, consider disabling it instead.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button color="red" loading={deleting} onClick={handleConfirmDelete}>
            Delete
          </Button>
        </Group>
      </Modal>
    </Stack>
  );
}
