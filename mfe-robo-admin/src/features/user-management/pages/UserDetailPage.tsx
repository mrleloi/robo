import { useEffect, useState } from 'react';

import { Card, CardContent, CardHeader, Chip, Modal, Table, useOverlayState } from '@heroui/react';
import { ArrowLeft, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { LoadingState } from '../../../core/components/LoadingState';
import { PageHeader } from '../../../core/components/PageHeader';
import { UserFormModal } from '../components/UserFormModal';
import {
  useAssignableClients,
  useAssignManagedClient,
  useDeleteUser,
  useManagedClients,
  useRemoveManagedClient,
  useRoleMap,
  useUser,
} from '../hooks/useUsers';
import type { ManagedClient } from '../types/user.types';

const TR_ROLE_NAME = 'Trading Representative';

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: user, isLoading } = useUser(id!);
  const roleMap = useRoleMap();
  const deleteUser = useDeleteUser();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [clientToRemove, setClientToRemove] = useState<ManagedClient | null>(null);

  const roleName = user ? (roleMap[user.roleId] ?? '') : '';
  const isTr = roleName === TR_ROLE_NAME;

  const { data: managedClients, isLoading: isLoadingClients } = useManagedClients(id!, isTr);
  const removeMutation = useRemoveManagedClient();

  const statusColorMap: Record<string, 'success' | 'danger' | 'default'> = {
    active: 'success',
    inactive: 'danger',
  };

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="User Detail"
          breadcrumbs={[
            { label: 'User Management', path: '/user-management' },
            { label: 'Loading...' },
          ]}
        />
        <LoadingState type="detail" />
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <PageHeader
          title="User Not Found"
          breadcrumbs={[
            { label: 'User Management', path: '/user-management' },
            { label: 'Not Found' },
          ]}
        />
        <p className="text-default-500">The user could not be found.</p>
      </div>
    );
  }

  const fullName =
    user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username;
  const status = user.status ?? 'active';
  const statusColor = statusColorMap[status] ?? 'default';

  const handleDelete = () => {
    if (!window.confirm(`Are you sure you want to delete user "${user.username}"?`)) return;
    deleteUser.mutate(user.id, {
      onSuccess: () => {
        navigate('/user-management');
      },
    });
  };

  const handleRemoveClient = (client: ManagedClient) => {
    setClientToRemove(client);
  };

  const confirmRemoveClient = () => {
    if (!clientToRemove) return;
    removeMutation.mutate(
      { userId: id!, clientId: clientToRemove.clientId },
      { onSuccess: () => setClientToRemove(null) },
    );
  };

  return (
    <div>
      <PageHeader
        title={fullName}
        breadcrumbs={[{ label: 'User Management', path: '/user-management' }, { label: fullName }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              startContent={<ArrowLeft size={16} />}
              onPress={() => {
                navigate('/user-management');
              }}
            >
              Back
            </Button>
            <PermissionGate permission="users:update">
              <Button
                color="primary"
                variant="ghost"
                size="sm"
                startContent={<Pencil size={16} />}
                onPress={() => setIsEditOpen(true)}
              >
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate permission="users:delete">
              <Button
                color="danger"
                variant="ghost"
                size="sm"
                startContent={<Trash2 size={16} />}
                onPress={handleDelete}
                isLoading={deleteUser.isPending}
              >
                Delete
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold">User Information</h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InfoField label="Username" value={user.username} />
            <InfoField label="Full Name" value={fullName} />
            <InfoField label="Role" value={roleMap[user.roleId] ?? user.roleId} />
            <div>
              <p className="text-sm text-default-400 mb-1">Status</p>
              <Chip variant="soft" size="sm" color={statusColor}>
                {status}
              </Chip>
            </div>
            <InfoField label="Company ID" value={user.companyId ?? '-'} />
            <InfoField label="Contact ID" value={user.contactId ?? '-'} />
            <InfoField
              label="Last Login"
              value={user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
            />
            <InfoField label="Created" value={new Date(user.createdAt).toLocaleString()} />
            <InfoField label="Updated" value={new Date(user.updatedAt).toLocaleString()} />
          </div>
        </CardContent>
      </Card>

      {isTr && (
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold">
                Managed Clients
                {managedClients && (
                  <span className="text-sm font-normal text-default-400 ml-2">
                    ({managedClients.length})
                  </span>
                )}
              </h3>
              <Button
                size="sm"
                color="primary"
                startContent={<Plus size={16} />}
                onPress={() => setIsAssignOpen(true)}
              >
                Add Client
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(() => {
              if (isLoadingClients) return <LoadingState type="detail" />;
              if (!managedClients || managedClients.length === 0) {
                return (
                  <p className="text-default-400 text-sm">
                    This trading representative has no managed clients.
                  </p>
                );
              }
              return (
                <Table>
                  <Table.ScrollContainer>
                    <Table.Content aria-label="Managed clients">
                      <Table.Header>
                        <Table.Column key="username" id="username" isRowHeader>
                          Username
                        </Table.Column>
                        <Table.Column key="name" id="name">
                          Name
                        </Table.Column>
                        <Table.Column key="status" id="status">
                          Status
                        </Table.Column>
                        <Table.Column key="actions" id="actions" className="w-12" />
                      </Table.Header>
                      <Table.Body>
                        {managedClients.map((client) => {
                          const clientFullName =
                            client.firstName && client.lastName
                              ? `${client.firstName} ${client.lastName}`
                              : (client.clientName ?? '-');
                          const clientStatus = client.status ?? 'active';
                          const clientStatusColor =
                            statusColorMap[clientStatus] ?? ('default' as const);

                          return (
                            <Table.Row key={client.clientId} id={client.clientId}>
                              <Table.Cell>{client.username ?? '-'}</Table.Cell>
                              <Table.Cell>{clientFullName}</Table.Cell>
                              <Table.Cell>
                                <Chip variant="soft" size="sm" color={clientStatusColor}>
                                  {clientStatus}
                                </Chip>
                              </Table.Cell>
                              <Table.Cell>
                                <Button
                                  isIconOnly
                                  size="sm"
                                  variant="ghost"
                                  color="danger"
                                  onPress={() => handleRemoveClient(client)}
                                  isDisabled={removeMutation.isPending}
                                  aria-label="Remove client"
                                >
                                  <X size={14} />
                                </Button>
                              </Table.Cell>
                            </Table.Row>
                          );
                        })}
                      </Table.Body>
                    </Table.Content>
                  </Table.ScrollContainer>
                </Table>
              );
            })()}
          </CardContent>
        </Card>
      )}

      <UserFormModal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} user={user} />

      {isTr && (
        <AssignClientModal
          userId={id!}
          isOpen={isAssignOpen}
          onClose={() => setIsAssignOpen(false)}
        />
      )}

      <ConfirmRemoveModal
        client={clientToRemove}
        isPending={removeMutation.isPending}
        onConfirm={confirmRemoveClient}
        onClose={() => setClientToRemove(null)}
      />
    </div>
  );
}

function InfoField({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <p className="text-sm text-default-400 mb-1">{label}</p>
      <p className="text-foreground">{value}</p>
    </div>
  );
}

function ConfirmRemoveModal({
  client,
  isPending,
  onConfirm,
  onClose,
}: {
  readonly client: ManagedClient | null;
  readonly isPending: boolean;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}) {
  const state = useOverlayState({
    isOpen: !!client,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  const displayName = client ? (client.clientName ?? client.username ?? client.clientId) : '';

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container size="sm">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Remove Managed Client</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="p-4">
              <p className="text-sm text-foreground/80">
                Are you sure you want to remove <strong>{displayName}</strong> from the managed
                clients list?
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={onClose} isDisabled={isPending}>
                Cancel
              </Button>
              <Button color="danger" onPress={onConfirm} isLoading={isPending}>
                Remove
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

function AssignClientModal({
  userId,
  isOpen,
  onClose,
}: {
  readonly userId: string;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const { data: assignableClients, isLoading } = useAssignableClients(
    userId,
    debouncedSearch || undefined,
    isOpen,
  );
  const assignMutation = useAssignManagedClient();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) {
        setSearch('');
        setDebouncedSearch('');
        onClose();
      }
    },
  });

  const handleAssign = (targetUserId: string) => {
    assignMutation.mutate({ userId, clientId: targetUserId }, { onSuccess: () => {} });
  };

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Add Managed Client</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="p-4">
              <div className="relative mb-3">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-default-400"
                />
                <input
                  type="text"
                  placeholder="Search by name or username..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-default-200 rounded-lg outline-none focus:border-primary"
                />
              </div>
              {(() => {
                if (isLoading) return <LoadingState type="detail" />;
                if (!assignableClients || assignableClients.length === 0) {
                  return (
                    <p className="text-default-400 text-sm text-center py-4">
                      {search.trim()
                        ? `No clients match "${search}"`
                        : 'No assignable clients available.'}
                    </p>
                  );
                }
                return (
                  <Table>
                    <Table.ScrollContainer>
                      <Table.Content aria-label="Assignable clients">
                        <Table.Header>
                          <Table.Column key="username" id="a-username" isRowHeader>
                            Username
                          </Table.Column>
                          <Table.Column key="name" id="a-name">
                            Name
                          </Table.Column>
                          <Table.Column key="action" id="a-action" className="w-20" />
                        </Table.Header>
                        <Table.Body>
                          {assignableClients.map((client) => {
                            const fullName =
                              client.firstName && client.lastName
                                ? `${client.firstName} ${client.lastName}`
                                : '-';

                            return (
                              <Table.Row key={client.userId} id={`assign-${client.userId}`}>
                                <Table.Cell>{client.username ?? '-'}</Table.Cell>
                                <Table.Cell>{fullName}</Table.Cell>
                                <Table.Cell>
                                  <Button
                                    size="sm"
                                    color="primary"
                                    onPress={() => client.userId && handleAssign(client.userId)}
                                    isDisabled={assignMutation.isPending}
                                  >
                                    Add
                                  </Button>
                                </Table.Cell>
                              </Table.Row>
                            );
                          })}
                        </Table.Body>
                      </Table.Content>
                    </Table.ScrollContainer>
                  </Table>
                );
              })()}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={onClose}>
                Close
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
