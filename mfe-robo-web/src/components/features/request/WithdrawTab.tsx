import { Alert, Button, Input, Label, TextField } from '@heroui/react';

import NotificationModal from '@/components/common/modals/NotificationModal';

import { useNotification } from '@/hooks/useNotification';

interface WithdrawTabProps {
  selectedAccount: string;
  withdrawType: 'partial' | 'full' | '';
  setWithdrawType: (type: 'partial' | 'full') => void;
  withdrawAmount: string;
  setWithdrawAmount: (amount: string) => void;
  liquidatePortfolio: boolean;
  setLiquidatePortfolio: (value: boolean) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
}

const MIN_WITHDRAWAL = 100;

const withdrawOptions = [
  {
    value: 'partial' as const,
    label: 'Partial Withdrawal',
    description: 'Withdraw a specified amount from this account',
  },
  {
    value: 'full' as const,
    label: 'Full Withdrawal',
    description:
      'Liquidate my entire portfolio, following which withdraw all my funds from this account',
  },
];

export default function WithdrawTab({
  withdrawType,
  setWithdrawType,
  withdrawAmount,
  setWithdrawAmount,
  liquidatePortfolio,
  setLiquidatePortfolio,
  onSubmit,
  isSubmitting = false,
}: WithdrawTabProps) {
  const { notification, closeNotification } = useNotification();

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow numbers with decimals (max 2 decimal places)
    if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
      setWithdrawAmount(value);
    }
  };

  return (
    <div className="space-y-6 pt-4">
      <h2 className="text-xl font-semibold text-left">Withdraw from your account</h2>

      <fieldset>
        <legend className="text-sm font-medium mb-3 text-left">What would you like to do?</legend>
        <div className="space-y-2">
          {withdrawOptions.map((option) => {
            const isSelected = withdrawType === option.value;
            return (
              <label
                key={option.value}
                className={`flex items-start gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-accent/10 border-accent shadow-sm'
                    : 'border-default-200 hover:border-default-400 hover:bg-default-50'
                }`}
              >
                <input
                  type="radio"
                  name="withdrawType"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => setWithdrawType(option.value)}
                  className="sr-only"
                />
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 transition-colors ${
                    isSelected ? 'border-accent bg-accent' : 'border-default-300'
                  }`}
                >
                  {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
                <span className="text-sm text-left">
                  <span
                    className={
                      isSelected ? 'font-medium text-accent' : 'font-medium text-foreground'
                    }
                  >
                    {option.label}
                  </span>
                  <span className={isSelected ? ' text-accent/80' : ' text-foreground/60'}>
                    {' - '}
                    {option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {withdrawType === 'partial' && (
        <>
          <TextField className="max-w-md">
            <Label>Withdrawal Amount (SGD)</Label>
            <Input value={withdrawAmount} onChange={handleAmountChange} placeholder="0.00" />
            <p className="text-xs text-foreground/50 mt-1">
              Minimum withdrawal: {MIN_WITHDRAWAL} SGD
            </p>
          </TextField>

          <Alert status="danger">
            <Alert.Content>
              <Alert.Description>
                *After the relevant securities are sold, your funds will be transferred to the your
                bank account on our records from your standing instruction provided previously.
                Note: We are not able to transfer to third party accounts.
              </Alert.Description>
            </Alert.Content>
          </Alert>

          <Button variant="danger" onPress={onSubmit} isDisabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Withdrawal Request'}
          </Button>
        </>
      )}

      {withdrawType === 'full' && (
        <>
          <div>
            <p className="text-sm font-medium mb-4 text-left">
              Are you sure you want to liquidate your portfolio?
            </p>
            <label
              className={`inline-flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                liquidatePortfolio
                  ? 'bg-accent/10 border-accent shadow-sm'
                  : 'border-default-200 hover:border-default-400 hover:bg-default-50'
              }`}
            >
              <input
                type="checkbox"
                checked={liquidatePortfolio}
                onChange={(e) => setLiquidatePortfolio(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded border-2 shrink-0 transition-colors ${
                  liquidatePortfolio ? 'border-accent bg-accent' : 'border-default-300'
                }`}
              >
                {liquidatePortfolio && (
                  <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2 6L5 9L10 3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <span
                className={`text-sm ${liquidatePortfolio ? 'font-medium text-accent' : 'text-foreground'}`}
              >
                I agree
              </span>
            </label>
          </div>

          <Alert status="danger">
            <Alert.Content>
              <Alert.Description>
                *After the relevant securities are sold, your funds will be transferred to the your
                bank account on our records from your standing instruction provided previously.
                Note: We are not able to transfer to third party accounts.
              </Alert.Description>
            </Alert.Content>
          </Alert>

          <Button
            variant="danger"
            onPress={onSubmit}
            isDisabled={isSubmitting || !liquidatePortfolio}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Withdrawal Request'}
          </Button>
        </>
      )}

      {/* Notification Modal */}
      <NotificationModal {...notification} onClose={closeNotification} />
    </div>
  );
}
