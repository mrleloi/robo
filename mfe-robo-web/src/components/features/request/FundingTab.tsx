import { useState } from 'react';

import { Button, Card, Input, Label, Radio, RadioGroup, TextField } from '@heroui/react';
import { AxiosError } from 'axios';

import { NotificationModal } from '@/components/common/modals/NotificationModal';

import { useCreateFundingRequest } from '@/hooks/fundingRequests/useFundingQueries';
import { useNotification } from '@/hooks/useNotification';

import qr from '@/assets/images/qr-code.png';

interface FundingTabProps {
  selectedAccount: string;
}

const ACCEPTED_FILE_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/heic',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MIN_AMOUNT = 100;
const MAX_AMOUNT = 1000000;

export default function FundingTab({ selectedAccount }: FundingTabProps) {
  const [fundingAmount, setFundingAmount] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const createFundingMutation = useCreateFundingRequest();
  const { notification, showNotification, closeNotification } = useNotification();

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow numbers with decimals
    if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
      setFundingAmount(value);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file type
    if (
      !ACCEPTED_FILE_TYPES.includes(file.type) &&
      !file.name.match(/\.(pdf|jpg|jpeg|png|heic)$/i)
    ) {
      showNotification(
        'File format not supported. Please upload PDF, JPG, PNG, or HEIC files only.',
        'Error',
      );
      e.target.value = '';
      return;
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      showNotification('File exceeds 10MB limit', 'Error');
      e.target.value = '';
      return;
    }

    setUploadedFile(file);
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
  };

  const handleSubmit = async () => {
    // Validate amount
    const amount = parseFloat(fundingAmount);
    if (isNaN(amount) || amount < MIN_AMOUNT) {
      showNotification(`Amount must be at least ${MIN_AMOUNT} SGD`, 'Error');
      return;
    }
    if (amount > MAX_AMOUNT) {
      showNotification(`Amount must not exceed ${MAX_AMOUNT.toLocaleString()} SGD`, 'Error');
      return;
    }

    // Validate file
    if (!uploadedFile) {
      showNotification('Please upload a transaction proof document', 'Error');
      return;
    }

    if (!selectedAccount) {
      showNotification('Please select an account', 'Error');
      return;
    }

    try {
      await createFundingMutation.mutateAsync({
        accountId: selectedAccount,
        amount: amount,
        currency: 'SGD',
        proofOfTransfer: uploadedFile,
      });

      showNotification('Funding notification submitted successfully!', 'Success');

      // Reset form
      setFundingAmount('');
      setUploadedFile(null);
    } catch (error) {
      const errorMessage =
        error instanceof AxiosError
          ? error?.response?.data?.message
          : 'Failed to submit funding notification';
      showNotification(errorMessage, 'Error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
      {/* Left Column - Submit a Funding Notification */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-left">Submit a Funding Notification</h2>

        <RadioGroup value="submit_funding">
          <Label className="text-sm font-medium mb-2">What would you like to do?</Label>
          <Radio value="submit_funding">
            I/We want to submit a funding notification for this account
          </Radio>
        </RadioGroup>

        <TextField className="w-full">
          <Label>Amount (SGD)</Label>
          <Input value={fundingAmount} onChange={handleAmountChange} placeholder="0.00" />
          <p className="text-xs text-foreground/50 mt-1">
            Minimum: {MIN_AMOUNT} SGD | Maximum: {MAX_AMOUNT.toLocaleString()} SGD
          </p>
        </TextField>

        <div className="text-left">
          <p className="text-sm font-medium mb-2">Transaction Details</p>
          <input
            type="file"
            id="file-upload"
            accept=".pdf,.jpg,.jpeg,.png,.heic"
            onChange={handleFileSelect}
            className="hidden"
          />
          <label htmlFor="file-upload" className="cursor-pointer inline-block">
            <Button variant="primary" size="sm" className="pointer-events-none">
              + Select file to upload
            </Button>
          </label>
          <p className="text-xs text-foreground/50 mt-1">
            Accepted: PDF, JPG, PNG, HEIC | Max size: 10MB
          </p>

          {uploadedFile && (
            <Card className="mt-3">
              <Card.Content className="flex items-center justify-between px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{uploadedFile.name}</p>
                  <p className="text-xs text-foreground/50">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button size="sm" variant="danger-soft" onPress={handleRemoveFile}>
                  Remove
                </Button>
              </Card.Content>
            </Card>
          )}
        </div>

        <div className="text-left">
          <Button
            variant="primary"
            onPress={handleSubmit}
            isDisabled={createFundingMutation.isPending}
          >
            {createFundingMutation.isPending ? 'Submitting...' : 'Submit Funding Notification'}
          </Button>
        </div>
      </div>

      {/* Right Column - Funding Instructions */}
      <Card>
        <Card.Content className="space-y-4 p-6">
          <h3 className="text-xl font-semibold text-left">Funding Instructions</h3>
          <p className="text-sm text-foreground/70 text-left">
            There are a few easy ways for you to fund your UTRADE Robo account. Choose one that you
            find most convenient.
          </p>

          <div className="space-y-3 text-sm text-foreground/70 text-left">
            <div>
              <p className="font-medium">
                • Make a &quot;Bill Payment&quot; via internet Banking with DBS/POSB, UOB, Standard
                Chartered and HSBC.
              </p>
              <ul className="ml-4 space-y-1 mt-2 list-none">
                <li className="ml-2">○ Log in to your internet banking.</li>
                <li className="ml-2">
                  ○ Under &quot;Pay Bills&quot;, select &quot;Add New Payee&quot;.
                </li>
                <li className="ml-2">
                  ○ Under &quot;Billing Organization&quot;, look for &quot;UOB Kay Hian Pte
                  Ltd&quot; and select this.
                </li>
                <li className="ml-2">
                  ○ For Bill Payment through DBS/POSB, Standard Chartered and HSBC accounts, the
                  reference number is your 7-digit UTRADE Robo account number.
                </li>
                <li className="ml-2">
                  ○ For Bill Payment through UOB bank accounts, the reference number is UOB followed
                  by your 7-digit trading UTRADE Robo account number.
                </li>
              </ul>
            </div>

            <div>
              <p className="font-medium">• Funding via PayNow:</p>
              <p className="ml-4 mt-1">
                <span className="ml-2">Key in UOB Kay Hian&apos;s Unique Entity Number (UEN):</span>
                <br />
                <span className="ml-2">
                  <strong>UEN: 197000447WXXX</strong>
                </span>
                <br />
                <span className="ml-2">OR</span>
                <br />
                <span className="ml-2">Scan our unique QR Code below.</span>
              </p>

              {/* PayNow QR Code */}
              <div className="flex justify-start my-4 ml-2">
                <img
                  src={qr}
                  alt="PayNow QR Code"
                  className="w-64 h-64 object-contain border ml-4"
                />
              </div>

              <ul className="ml-4 space-y-1 list-none">
                <li className="ml-2">
                  ○ Enter your 7-digit UTRADE Robo account number as the &quot;Bill Reference
                  number&quot;.
                </li>
                <li className="ml-2">
                  ○ Please check that the registered name &quot;UOB Kay Hian Private Limited&quot;
                  appears as the payee.
                </li>
              </ul>
            </div>

            <div>
              <p className="font-medium">
                • Send cheque made payable to UOB Kay Hian Private Limited
              </p>
              <ul className="ml-4 space-y-1 mt-2 list-none">
                <li className="ml-2">
                  ○ Address: 83 Clemenceau Avenue, #10-01 UE Square, Singapore 239920.
                </li>
                <li className="ml-2">
                  ○ Please state your UTRADE Robo account number at the back of the cheque.
                </li>
              </ul>
            </div>

            <div>
              <p className="font-medium">• Visit UOB Kay Hian office to deposit Cash or Cheque</p>
              <ul className="ml-4 space-y-1 mt-2 list-none">
                <li className="ml-2">
                  ○ Address: 83 Clemenceau Avenue, #10-01 UE Square, Singapore 239920
                </li>
              </ul>
            </div>
          </div>

          <div className="text-xs text-foreground/60 space-y-2 pt-4 border-t text-left">
            <p>
              Please allow 1-2 business days for the funds transfer to be reflected in your account.
            </p>
            <p>
              Once we received the funds from your bank, we will invest the amount on the next
              business day, or as soon as is practical.
            </p>
            <p>
              <strong>*Note:</strong> No third party transfers will be accepted.
            </p>
          </div>
        </Card.Content>
      </Card>

      {/* Notification Modal */}
      <NotificationModal {...notification} onClose={closeNotification} />
    </div>
  );
}
