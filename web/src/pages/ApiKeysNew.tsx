// Enhanced API Keys page
import { useState, useEffect } from 'react';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Tag,
  Button,
  Modal,
  Form,
  TextInput,
  InlineNotification,
} from '@carbon/react';
import { Add, Copy, TrashCan, View } from '@carbon/icons-react';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';
import styles from './ApiKeysNew.module.scss';

export function ApiKeysNew() {
  const { apiKeys, addApiKey, deleteApiKey, fetchApiKeys } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKey, setNewKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteConfirmKey, setDeleteConfirmKey] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchApiKeys();
  }, [fetchApiKeys]);

  const handleCreate = async () => {
    setError(null);
    setCreating(true);
    try {
      const { apiKeysService } = await import('../services/apiKeys');
      const response = await apiKeysService.createApiKey({ name: newKeyName || undefined });
      
      // Normalize the response before adding to store
      const normalizedKey = {
        ...response,
        createdAt: response.createdAt && !isNaN(response.createdAt) && isFinite(response.createdAt) 
          ? response.createdAt 
          : Date.now(),
        lastUsedAt: response.lastUsedAt && !isNaN(response.lastUsedAt) && isFinite(response.lastUsedAt)
          ? response.lastUsedAt
          : undefined,
      };
      
      addApiKey(normalizedKey);
      setNewKey(response.key);
      setShowModal(false);
      setNewKeyName('');
      // Refresh the list to get the latest data
      await fetchApiKeys();
    } catch (error: any) {
      console.error('Failed to create API key:', error);
      setError(error.response?.data?.error?.message || error.message || 'Failed to create API key. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
  };

  const handleDeleteClick = (key: { id: string; name: string }) => {
    setDeleteConfirmKey(key);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmKey) return;
    
    setDeleting(true);
    setError(null);
    try {
      console.log('Deleting API key:', deleteConfirmKey.id);
      await deleteApiKey(deleteConfirmKey.id);
      console.log('Delete successful, refreshing list...');
      // Refresh the list to ensure it's updated
      await fetchApiKeys();
      setDeleteConfirmKey(null);
      console.log('List refreshed');
    } catch (error: any) {
      console.error('Failed to delete API key:', error);
      const errorMessage = error.response?.data?.error?.message || error.message || 'Failed to delete API key. Please try again.';
      setError(errorMessage);
      // Don't close modal on error so user can see the error
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <div className={styles.headerRow}>
              <Heading>API Keys</Heading>
              <Button
                onClick={() => setShowModal(true)}
                renderIcon={Add}
              >
                Create API Key
              </Button>
            </div>

            {error && (
              <InlineNotification
                kind="error"
                title="Error"
                subtitle={error}
                onClose={() => setError(null)}
                lowContrast
              />
            )}

            {newKey && (
              <InlineNotification
                kind="success"
                title="API Key Created"
                subtitle="Save this key - you won't see it again!"
                onClose={() => setNewKey(null)}
              />
            )}

            {newKey && (
              <Tile className={styles.warningTile}>
                <Stack gap={4}>
                  <Heading className={styles.headingSmall}>Your New API Key</Heading>
                  <div className={styles.apiKeyContainer}>
                    <code className={styles.apiKeyCode}>{newKey}</code>
                    <Button
                      size="sm"
                      onClick={() => handleCopy(newKey)}
                      renderIcon={Copy}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className={styles.warningText}>
                    ⚠️ This is the only time you'll see this key. Make sure to save it securely.
                  </p>
                </Stack>
              </Tile>
            )}

            <Tile>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeader>Name</TableHeader>
                    <TableHeader>API Key</TableHeader>
                    <TableHeader>Created</TableHeader>
                    <TableHeader>Last Used</TableHeader>
                    <TableHeader>Requests</TableHeader>
                    <TableHeader>Tokens</TableHeader>
                    <TableHeader>Status</TableHeader>
                    <TableHeader>Actions</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {apiKeys.map((key) => (
                    <TableRow key={key.id}>
                      <TableCell>{key.name}</TableCell>
                      <TableCell>
                        <code className={styles.codeSmall}>
                          {key.key ? key.key : `sk_••••••••${key.id.slice(-8)}`}
                        </code>
                      </TableCell>
                      <TableCell>
                        {key.createdAt && !isNaN(key.createdAt) && isFinite(key.createdAt)
                          ? formatDistanceToNow(new Date(key.createdAt), { addSuffix: true })
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {key.lastUsedAt && !isNaN(key.lastUsedAt) && isFinite(key.lastUsedAt)
                          ? formatDistanceToNow(new Date(key.lastUsedAt), { addSuffix: true })
                          : 'Never'}
                      </TableCell>
                      <TableCell>{key.requestsCount.toLocaleString()}</TableCell>
                      <TableCell>{key.tokensUsed.toLocaleString()}</TableCell>
                      <TableCell>
                        <Tag type={key.isActive ? 'green' : 'gray'} size="sm">
                          {key.isActive ? 'Active' : 'Inactive'}
                        </Tag>
                      </TableCell>
                      <TableCell>
                        <div className={styles.actionButtons}>
                          <Button
                            kind="ghost"
                            size="sm"
                            hasIconOnly
                            iconDescription="View Usage"
                            renderIcon={View}
                          />
                          <Button
                            kind="danger"
                            size="sm"
                            hasIconOnly
                            iconDescription="Delete"
                            onClick={() => handleDeleteClick({ id: key.id, name: key.name })}
                            renderIcon={TrashCan}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Tile>
          </Stack>
        </Column>
      </Grid>

      <Modal
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        modalHeading="Create API Key"
        primaryButtonText={creating ? "Creating..." : "Create"}
        secondaryButtonText="Cancel"
        onRequestSubmit={handleCreate}
        primaryButtonDisabled={creating}
      >
        <Form>
          <Stack gap={4}>
            <TextInput
              id="key-name"
              labelText="Key Name (optional)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="e.g., Production Key"
            />
            <p className={styles.helperText}>
              You'll be able to copy the API key after creation. Make sure to save it - you won't see it again!
            </p>
          </Stack>
        </Form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deleteConfirmKey}
        onRequestClose={() => setDeleteConfirmKey(null)}
        modalHeading="Delete API Key"
        primaryButtonText={deleting ? "Deleting..." : "Delete"}
        secondaryButtonText="Cancel"
        onRequestSubmit={handleDeleteConfirm}
        primaryButtonDisabled={deleting}
      >
        <Stack gap={4}>
          <p>
            Are you sure you want to delete the API key <strong>"{deleteConfirmKey?.name || 'Unnamed Key'}"</strong>?
          </p>
          <p style={{ color: '#da1e28', fontSize: '0.875rem', fontWeight: 'bold' }}>
            ⚠️ Warning: This action cannot be undone. Any applications using this key will stop working immediately.
          </p>
        </Stack>
      </Modal>
    </div>
  );
}

