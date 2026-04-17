import { useState, type SubmitEvent } from 'react';

import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { useCreateUser, useRoles, useUpdateUser } from '../hooks/useUsers';
import type { AdminUser } from '../types/user.types';

interface UserFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly user?: AdminUser | null;
}

const departmentOptions = [
  { value: 'Operations', label: 'Operations' },
  { value: 'Client Services', label: 'Client Services' },
  { value: 'Investments', label: 'Investments' },
  { value: 'Compliance', label: 'Compliance' },
  { value: 'IT', label: 'IT' },
];

interface FormState {
  username: string;
  credential: string;
  firstName: string;
  lastName: string;
  roleId: string;
  department: string;
}

function getInitialState(user?: AdminUser | null): FormState {
  if (user) {
    return {
      username: user.username,
      credential: '',
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      roleId: user.roleId,
      department: '',
    };
  }
  return {
    username: '',
    credential: '',
    firstName: '',
    lastName: '',
    roleId: '',
    department: 'Operations',
  };
}

export function UserFormModal({ isOpen, onClose, user }: UserFormModalProps) {
  // Use key to reset form state when modal opens/closes or user changes
  const key = `${isOpen}-${user?.id ?? 'new'}`;

  return <UserFormModalInner key={key} isOpen={isOpen} onClose={onClose} user={user} />;
}

function UserFormModalInner({ isOpen, onClose, user }: UserFormModalProps) {
  const isEditing = !!user;
  const [formData, setFormData] = useState<FormState>(() => getInitialState(user));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const { data: roles = [] } = useRoles();

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!isEditing && !formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (!isEditing && formData.username.trim().length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }
    if (!isEditing && !formData.credential.trim()) {
      newErrors.credential = 'This field is required';
    } else if (!isEditing && formData.credential.length < 6) {
      newErrors.credential = 'Must be at least 6 characters';
    }
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.roleId) newErrors.roleId = 'Role is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing && user) {
      updateUser.mutate(
        {
          id: user.id,
          data: {
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            roleId: formData.roleId,
            ...(formData.credential ? { password: formData.credential } : {}),
          },
        },
        {
          onSuccess: () => onClose(),
          onError: (err) =>
            setErrors({ submit: err instanceof Error ? err.message : 'Update failed' }),
        },
      );
    } else {
      createUser.mutate(
        {
          username: formData.username.trim().toLowerCase(),
          password: formData.credential,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          roleId: formData.roleId,
          department: formData.department || undefined,
        },
        {
          onSuccess: () => onClose(),
          onError: (err) =>
            setErrors({ submit: err instanceof Error ? err.message : 'Creation failed' }),
        },
      );
    }
  };

  const isPending = createUser.isPending || updateUser.isPending;

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit User' : 'Create New User'}
      onSubmit={handleSubmit}
      isSubmitting={isPending}
      submitLabel={isEditing ? 'Save Changes' : 'Create User'}
      size="lg"
    >
      <div className="space-y-4">
        {errors.submit && (
          <div className="p-3 bg-danger-50 border border-danger-200 rounded-md text-danger text-sm">
            {errors.submit}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!isEditing && (
            <Input
              label="Username"
              placeholder="johndoe"
              value={formData.username}
              onValueChange={(v) => setFormData((p) => ({ ...p, username: v }))}
              isInvalid={!!errors.username}
              errorMessage={errors.username}
              isRequired
            />
          )}
          {!isEditing && (
            <Input
              label="Password"
              type="password"
              placeholder="Min 6 characters"
              value={formData.credential}
              onValueChange={(v) => setFormData((p) => ({ ...p, credential: v }))}
              isInvalid={!!errors.credential}
              errorMessage={errors.credential}
              isRequired
            />
          )}
          <Input
            label="First Name"
            value={formData.firstName}
            onValueChange={(v) => setFormData((p) => ({ ...p, firstName: v }))}
            isInvalid={!!errors.firstName}
            errorMessage={errors.firstName}
            isRequired
          />
          <Input
            label="Last Name"
            value={formData.lastName}
            onValueChange={(v) => setFormData((p) => ({ ...p, lastName: v }))}
            isInvalid={!!errors.lastName}
            errorMessage={errors.lastName}
            isRequired
          />
          <Select
            label="Role"
            selectedKeys={formData.roleId ? [formData.roleId] : []}
            onSelectionChange={(key) => {
              setFormData((p) => ({ ...p, roleId: (key as string) ?? '' }));
            }}
            isInvalid={!!errors.roleId}
            errorMessage={errors.roleId}
            isRequired
          >
            {roles.map((role) => (
              <ListBoxItem key={role.id} id={role.id}>
                {role.displayName}
              </ListBoxItem>
            ))}
          </Select>
          {!isEditing && (
            <Select
              label="Department"
              selectedKeys={formData.department ? [formData.department] : []}
              onSelectionChange={(key) => {
                setFormData((p) => ({ ...p, department: (key as string) ?? '' }));
              }}
            >
              {departmentOptions.map((opt) => (
                <ListBoxItem key={opt.value} id={opt.value}>
                  {opt.label}
                </ListBoxItem>
              ))}
            </Select>
          )}
        </div>

        {isEditing && (
          <Input
            label="New Password (optional)"
            type="password"
            placeholder="Leave blank to keep current password"
            value={formData.credential}
            onValueChange={(v) => setFormData((p) => ({ ...p, credential: v }))}
          />
        )}
      </div>
    </FormModal>
  );
}
