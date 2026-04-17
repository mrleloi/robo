import { useState } from 'react';

import { useAuthStore } from '@/store/useAuthStore';
import { Button, Card, Chip, Input, Label, TextField } from '@heroui/react';
import { AxiosError } from 'axios';

import NotificationModal from '@/components/common/modals/NotificationModal';

import { useUpdateBankInfo } from '@/hooks/accounts/useAccountQueries';
import { useNotification } from '@/hooks/useNotification';

const AccountProfilePage = () => {
  const user = useAuthStore((state) => state.user);
  const restoreSession = useAuthStore((state) => state.restoreSession);

  const { notification, showNotification, closeNotification } = useNotification();
  const updateBankInfoMutation = useUpdateBankInfo();

  const [isEditingBank, setIsEditingBank] = useState(false);
  const [bankForm, setBankForm] = useState({
    bankAccountNumber: user?.account?.bankAccountNumber ?? '',
    bankName: user?.account?.bankName ?? '',
    bankCode: user?.account?.bankCode ?? '',
    beneficiaryName: user?.account?.beneficiaryName ?? '',
  });

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.client?.name;

  const handleEditBank = () => {
    setBankForm({
      bankAccountNumber: user?.account?.bankAccountNumber ?? '',
      bankName: user?.account?.bankName ?? '',
      bankCode: user?.account?.bankCode ?? '',
      beneficiaryName: user?.account?.beneficiaryName ?? '',
    });
    setIsEditingBank(true);
  };

  const handleCancelEdit = () => {
    setIsEditingBank(false);
  };

  const handleSaveBank = async () => {
    if (!user?.account?.id) return;

    if (
      !bankForm.bankAccountNumber ||
      !bankForm.bankName ||
      !bankForm.bankCode ||
      !bankForm.beneficiaryName
    ) {
      showNotification('Please fill in all bank information fields');
      return;
    }

    try {
      await updateBankInfoMutation.mutateAsync({
        accountId: user.account.id,
        data: bankForm,
      });
      setIsEditingBank(false);
      showNotification('Bank information updated successfully!', 'Success');
      // Refresh user data to reflect updated bank info
      await restoreSession();
    } catch (error) {
      let errorMessage = 'Failed to update bank information';
      if (error instanceof AxiosError && error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      showNotification(errorMessage);
    }
  };

  const hasBankInfo = user?.account?.bankAccountNumber;

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <Card.Header className="px-6 py-4 flex items-center justify-between">
            <Card.Title className="text-lg font-bold">My Profile</Card.Title>
            {user?.client?.status && (
              <Chip
                size="sm"
                color={user.client.status === 'ACTIVE' ? 'success' : 'default'}
                variant="soft"
              >
                {user.client.status}
              </Chip>
            )}
          </Card.Header>

          <Card.Content className="px-6 pb-6 space-y-8">
            {/* Personal Info */}
            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground/60 uppercase tracking-wide">
                Personal Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField isReadOnly className="w-full">
                  <Label>Username / Login ID</Label>
                  <Input value={user?.username ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Name</Label>
                  <Input value={fullName ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>NRIC</Label>
                  <Input value={user?.client?.nric ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Gender</Label>
                  <Input value={user?.client?.gender ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Date of Birth</Label>
                  <Input value={user?.client?.dateOfBirth ?? '-'} />
                </TextField>
              </div>
            </section>

            {/* Account Info */}
            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground/60 uppercase tracking-wide">
                Account Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField isReadOnly className="w-full">
                  <Label>Account ID</Label>
                  <Input value={user?.account?.id ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Account Name</Label>
                  <Input value={user?.account?.name ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Account Status</Label>
                  <Input value={user?.account?.status ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Company ID</Label>
                  <Input value={user?.companyId ?? '-'} />
                </TextField>
              </div>
            </section>
          </Card.Content>
        </Card>

        {/* Bank Information Card */}
        <Card>
          <Card.Header className="px-6 py-4 flex items-center justify-between">
            <Card.Title className="text-lg font-bold">Bank Information</Card.Title>
            {!isEditingBank && (
              <Button variant="outline" size="sm" onPress={handleEditBank}>
                {hasBankInfo ? 'Edit' : 'Add Bank Info'}
              </Button>
            )}
          </Card.Header>

          <Card.Content className="px-6 pb-6">
            {isEditingBank && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <TextField className="w-full">
                    <Label>Bank Account Number</Label>
                    <Input
                      value={bankForm.bankAccountNumber}
                      onChange={(e) =>
                        setBankForm((prev) => ({ ...prev, bankAccountNumber: e.target.value }))
                      }
                      placeholder="e.g. 1234567890"
                    />
                  </TextField>

                  <TextField className="w-full">
                    <Label>Bank Name</Label>
                    <Input
                      value={bankForm.bankName}
                      onChange={(e) =>
                        setBankForm((prev) => ({ ...prev, bankName: e.target.value }))
                      }
                      placeholder="e.g. United Overseas Bank"
                    />
                  </TextField>

                  <TextField className="w-full">
                    <Label>Bank Code (SWIFT)</Label>
                    <Input
                      value={bankForm.bankCode}
                      onChange={(e) =>
                        setBankForm((prev) => ({ ...prev, bankCode: e.target.value }))
                      }
                      placeholder="e.g. UOVBSGSG"
                    />
                  </TextField>

                  <TextField className="w-full">
                    <Label>Beneficiary Name</Label>
                    <Input
                      value={bankForm.beneficiaryName}
                      onChange={(e) =>
                        setBankForm((prev) => ({ ...prev, beneficiaryName: e.target.value }))
                      }
                      placeholder="e.g. John Doe"
                    />
                  </TextField>
                </div>

                <div className="flex gap-3 justify-end pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={handleCancelEdit}
                    isDisabled={updateBankInfoMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={handleSaveBank}
                    isDisabled={updateBankInfoMutation.isPending}
                  >
                    {updateBankInfoMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>
            )}
            {!isEditingBank && hasBankInfo && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField isReadOnly className="w-full">
                  <Label>Bank Account Number</Label>
                  <Input value={user?.account?.bankAccountNumber ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Bank Name</Label>
                  <Input value={user?.account?.bankName ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Bank Code (SWIFT)</Label>
                  <Input value={user?.account?.bankCode ?? '-'} />
                </TextField>

                <TextField isReadOnly className="w-full">
                  <Label>Beneficiary Name</Label>
                  <Input value={user?.account?.beneficiaryName ?? '-'} />
                </TextField>
              </div>
            )}
            {!isEditingBank && !hasBankInfo && (
              <p className="text-foreground/50 text-sm">
                No bank information on file. Click &ldquo;Add Bank Info&rdquo; to add your bank
                details for withdrawals.
              </p>
            )}
          </Card.Content>
        </Card>
      </div>

      <NotificationModal {...notification} onClose={closeNotification} />
    </>
  );
};

export default AccountProfilePage;
