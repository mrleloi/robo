import { useState, type SubmitEvent } from 'react';

import { Card, CardContent } from '@heroui/react';

import {
  CompatButton as Button,
  CompatInput as Input,
} from '../../../core/components/heroui-compat';
import { useChangePassword } from '../hooks/useSettings';

export function ChangePasswordTab() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');

  const changePassword = useChangePassword();

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!currentPassword) newErrors.currentPassword = 'Current password is required';
    if (!newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8 || newPassword.length > 12) {
      newErrors.newPassword = 'Password must be between 8 to 12 characters';
    } else if (!/[a-z]/.test(newPassword)) {
      newErrors.newPassword = 'Must contain at least 1 lowercase letter';
    } else if (!/[A-Z]/.test(newPassword)) {
      newErrors.newPassword = 'Must contain at least 1 uppercase letter';
    } else if (!/\d/.test(newPassword)) {
      newErrors.newPassword = 'Must contain at least 1 numeric character';
    } else if (!/[~`!@#$%^&*()\-_+={}[\]|\\;:"<>,./?]/.test(newPassword)) {
      newErrors.newPassword = 'Must contain at least 1 special character';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage('');

    if (!validate()) return;

    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setSuccessMessage('Password changed successfully.');
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
          setErrors({});
        },
        onError: (err) => {
          setErrors({
            submit: err instanceof Error ? err.message : 'Failed to change password',
          });
        },
      },
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardContent>
          <h3 className="text-lg font-semibold mb-4">Change Password</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {errors.submit && (
              <div className="p-3 bg-danger-50 border border-danger-200 rounded-md text-danger text-sm">
                {errors.submit}
              </div>
            )}

            {successMessage && (
              <div className="p-3 bg-success-50 border border-success-200 rounded-md text-success text-sm">
                {successMessage}
              </div>
            )}

            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onValueChange={setCurrentPassword}
              isInvalid={!!errors.currentPassword}
              errorMessage={errors.currentPassword}
              isRequired
            />

            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onValueChange={setNewPassword}
              isInvalid={!!errors.newPassword}
              errorMessage={errors.newPassword}
              isRequired
            />

            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onValueChange={setConfirmPassword}
              isInvalid={!!errors.confirmPassword}
              errorMessage={errors.confirmPassword}
              isRequired
            />

            <Button
              type="submit"
              color="primary"
              isLoading={changePassword.isPending}
              className="mt-2"
            >
              Change Password
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="text-sm text-default-500 space-y-2 pt-4">
        <p>Password requirements:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Passwords are case sensitive</li>
          <li>Must be between 8 to 12 characters in length</li>
          <li>Must contain at least 1 lowercase letter [a-z]</li>
          <li>Must contain at least 1 uppercase letter [A-Z]</li>
          <li>Must contain at least 1 numeric character [0-9]</li>
          <li>{`Must contain at least 1 special character: ~\`!@#$%^&*()-_+={}[]|\\;:"<>,./?`}</li>
        </ul>
        <p className="mt-3">You will be prompted to change your password every 90 days.</p>
        <p>The previous password can only be recycled upon 6 password change cycles.</p>
      </div>
    </div>
  );
}
