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
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import {
  createCategory,
  deleteCategory,
  fetchAllCategories,
  toggleCategoryActive,
  updateCategory,
} from '../services/categoryService';
import { uploadImageToStorage } from '../services/storageService';
import { formatDateTime } from '../utils/formatters';
import { validateRequired } from '../utils/validators';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const [modalOpened, { open: openModal, close: closeModal }] =
    useDisclosure(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    initialValues: {
      name: '',
      description: '',
      image_url: '',
      sort_order: 0,
      is_active: true,
    },
    validate: {
      name: (v) => validateRequired(v, 'Category name'),
    },
  });

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAllCategories();
      setCategories(data);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCategories());
  }, [loadCategories]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setImageFile(null);
    form.setValues({
      name: '',
      description: '',
      image_url: '',
      sort_order: categories.length,
      is_active: true,
    });
    openModal();
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setImageFile(null);
    form.setValues({
      name: cat.name || '',
      description: cat.description || '',
      image_url: cat.image_url || '',
      sort_order: cat.sort_order ?? 0,
      is_active: Boolean(cat.is_active),
    });
    openModal();
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      let imageUrl = values.image_url;
      if (imageFile) {
        imageUrl = await uploadImageToStorage(imageFile, 'categories');
      }

      const payload = { ...values, image_url: imageUrl };
      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
        notifications.show({
          title: 'Category Updated',
          message: `${values.name} has been updated.`,
          color: 'teal',
        });
      } else {
        await createCategory(payload);
        notifications.show({
          title: 'Category Created',
          message: `${values.name} has been added.`,
          color: 'teal',
        });
      }
      closeModal();
      await loadCategories();
    } catch (err) {
      notifications.show({
        title: 'Save Failed',
        message: err.message || 'Could not save category.',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await toggleCategoryActive(cat.id, !cat.is_active);
      setCategories((prev) =>
        prev.map((c) =>
          c.id === cat.id ? { ...c, is_active: !c.is_active } : c
        )
      );
    } catch (err) {
      notifications.show({
        title: 'Update Failed',
        message: err.message || 'Could not update category status.',
        color: 'red',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      notifications.show({
        title: 'Category Deleted',
        message: `${deleteTarget.name} was removed.`,
        color: 'teal',
      });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      notifications.show({
        title: 'Cannot Delete Category',
        message:
          err.message ||
          'Ensure no products are assigned to this category before deleting.',
        color: 'red',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <div>
          <Title order={2}>Categories</Title>
          <Text size="sm" c="dimmed">
            Organize your momo menu categories and display order
          </Text>
        </div>
        <Button
          color="indigo"
          leftSection={<IconPlus size={16} />}
          onClick={handleOpenCreate}
        >
          Add Category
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

      <Paper withBorder radius="md" bg="white" style={{ overflowX: 'auto' }}>
        {loading ? (
          <Stack p="md" gap="sm">
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </Stack>
        ) : categories.length === 0 ? (
          <Text p="xl" ta="center" c="dimmed">
            No categories found. Add your first category to get started.
          </Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Order</Table.Th>
                <Table.Th>Category</Table.Th>
                <Table.Th>Description</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Created</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {categories.map((cat) => (
                <Table.Tr key={cat.id}>
                  <Table.Td fw={600}>{cat.sort_order ?? 0}</Table.Td>
                  <Table.Td>
                    <Group gap="sm">
                      <Avatar src={cat.image_url} radius="md" color="indigo">
                        🥟
                      </Avatar>
                      <Text fw={600}>{cat.name}</Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed" lineClamp={1} maw={260}>
                      {cat.description || '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Switch
                      checked={Boolean(cat.is_active)}
                      onChange={() => handleToggleActive(cat)}
                      color="teal"
                      label={
                        <Badge
                          color={cat.is_active ? 'teal' : 'gray'}
                          variant="light"
                          size="sm"
                        >
                          {cat.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      }
                    />
                  </Table.Td>
                  <Table.Td>{formatDateTime(cat.created_at)}</Table.Td>
                  <Table.Td ta="right">
                    <Group gap="xs" justify="flex-end">
                      <ActionIcon
                        variant="light"
                        color="indigo"
                        onClick={() => handleOpenEdit(cat)}
                        aria-label="Edit category"
                      >
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon
                        variant="light"
                        color="red"
                        onClick={() => setDeleteTarget(cat)}
                        aria-label="Delete category"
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
        title={editingCategory ? 'Edit Category' : 'Add Category'}
        size="md"
      >
        <form onSubmit={form.onSubmit(handleSave)}>
          <Stack gap="sm">
            <TextInput
              label="Category Name"
              placeholder="e.g., Steamed Momos"
              required
              {...form.getInputProps('name')}
            />
            <Textarea
              label="Description"
              placeholder="Optional description"
              minRows={2}
              {...form.getInputProps('description')}
            />
            <NumberInput
              label="Display Sort Order"
              min={0}
              allowDecimal={false}
              {...form.getInputProps('sort_order')}
            />
            <FileInput
              label="Upload Category Image (Supabase Storage)"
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
              label="Active (visible to customers)"
              color="teal"
              {...form.getInputProps('is_active', { type: 'checkbox' })}
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" color="indigo" loading={saving}>
                {editingCategory ? 'Update Category' : 'Create Category'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        opened={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Category"
        size="sm"
      >
        <Text size="sm">
          Are you sure you want to delete{' '}
          <strong>{deleteTarget?.name}</strong>? Categories with existing
          products cannot be deleted.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            color="red"
            loading={deleting}
            onClick={handleConfirmDelete}
          >
            Delete
          </Button>
        </Group>
      </Modal>
    </Stack>
  );
}
