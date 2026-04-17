import { useMemo, useState } from 'react';

import { useAuthStore } from '@/store/useAuthStore';
import { Card, Label, ListBox, ListBoxItem, Select, Tabs } from '@heroui/react';
import { AxiosError } from 'axios';
import { useSearchParams } from 'react-router';

import { REDEMPTION_TYPES } from '@/types/withdrawRequest';

import NotificationModal from '@/components/common/modals/NotificationModal';
import FundingTab from '@/components/features/request/FundingTab';
import ViewRequestsTab from '@/components/features/request/ViewRequestsTab';
import WithdrawTab from '@/components/features/request/WithdrawTab';

import { useMyAccounts } from '@/hooks/accounts/useAccountQueries';
import { useFundingRequests } from '@/hooks/fundingRequests/useFundingQueries';
import {
  useMyPortfolioRequests,
  usePendingConfirmations,
} from '@/hooks/portfolioRequests/usePortfolioRequestQueries';
import { useNotification } from '@/hooks/useNotification';
import {
  useCreateFundWithdrawal,
  useCreateInvestmentRedemption,
  useSubmitWithdrawRequest,
  useWithdrawRequests,
} from '@/hooks/withdrawRequests/useWithdrawQueries';

type TabType = 'funding' | 'withdraw' | 'requests';

export default function RequestPage() {
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabType) || 'funding';
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [withdrawType, setWithdrawType] = useState<'partial' | 'full' | ''>('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [liquidatePortfolio, setLiquidatePortfolio] = useState(false);

  const user = useAuthStore((state) => state.user);
  const { notification, showNotification, closeNotification } = useNotification();

  const { data: accountsData, isLoading: isLoadingAccounts } = useMyAccounts();
  const accounts = accountsData?.data || [];

  if (!selectedAccount && accounts.length > 0) {
    setSelectedAccount(accounts[0].id);
  }

  // Fetch withdraw requests
  const {
    data: withdrawRequestsData,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
  } = useWithdrawRequests({
    accountId: selectedAccount !== 'all' ? selectedAccount : undefined,
  });

  // Fetch funding requests for the "View My Requests" tab
  const { data: fundingRequestsData, isLoading: isLoadingFundingRequests } = useFundingRequests({
    accountId: selectedAccount !== 'all' ? selectedAccount : undefined,
  });

  // Fetch portfolio requests for the "View My Requests" tab
  const { data: portfolioRequestsData, isLoading: isLoadingPortfolioRequests } =
    useMyPortfolioRequests({
      accountId: selectedAccount !== 'all' ? selectedAccount : undefined,
    });

  // Fetch pending confirmations (admin-initiated requests targeting this user)
  const { data: pendingConfirmationsData, isLoading: isLoadingPendingConfirmations } =
    usePendingConfirmations();

  // Mutations
  const createFundWithdrawalMutation = useCreateFundWithdrawal();
  const createInvestmentRedemptionMutation = useCreateInvestmentRedemption();
  const submitWithdrawMutation = useSubmitWithdrawRequest();

  const extractErrorMessage = (error: unknown): string => {
    if (!(error instanceof AxiosError) || !error.response?.data) {
      return 'Failed to submit withdrawal request';
    }
    const data = error.response.data;
    if (data.message) return data.message;
    if (data.errors) {
      const firstKey = Object.keys(data.errors)[0];
      if (firstKey) {
        const val = data.errors[firstKey];
        return Array.isArray(val) ? val[0] : String(val);
      }
    }
    return 'Failed to submit withdrawal request';
  };

  const handlePartialWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount < 100) {
      showNotification('Minimum withdrawal amount is 100 SGD');
      return;
    }

    const bankInfo = user?.account;
    if (
      !bankInfo?.bankAccountNumber ||
      !bankInfo?.bankName ||
      !bankInfo?.bankCode ||
      !bankInfo?.beneficiaryName
    ) {
      showNotification(
        'Please update your bank information in your Profile before making a withdrawal',
      );
      return;
    }

    const fundWithdrawalResult = await createFundWithdrawalMutation.mutateAsync({
      accountId: selectedAccount,
      amount: amount,
      currency: 'SGD',
      withdrawalMethod: 'bank_transfer',
      bankAccountNumber: bankInfo.bankAccountNumber,
      bankName: bankInfo.bankName,
      bankCode: bankInfo.bankCode,
      beneficiaryName: bankInfo.beneficiaryName,
    });
    await submitWithdrawMutation.mutateAsync(fundWithdrawalResult.id);

    showNotification('Partial withdrawal request submitted successfully!');
    setWithdrawAmount('');
    setWithdrawType('');
    refetchRequests();
  };

  const handleFullWithdraw = async () => {
    if (!liquidatePortfolio) {
      showNotification('Please confirm that you want to liquidate your portfolio');
      return;
    }

    const redemptionResult = await createInvestmentRedemptionMutation.mutateAsync({
      accountId: selectedAccount,
      redemptionType: REDEMPTION_TYPES.FULL,
      settlementCurrency: 'SGD',
    });
    await submitWithdrawMutation.mutateAsync(redemptionResult.id);

    showNotification('Full withdrawal request submitted successfully!');
    setLiquidatePortfolio(false);
    setWithdrawType('');
    refetchRequests();
  };

  const handleSubmitWithdraw = async () => {
    if (!selectedAccount) {
      showNotification('Please select an account');
      return;
    }

    try {
      if (withdrawType === 'partial') await handlePartialWithdraw();
      else if (withdrawType === 'full') await handleFullWithdraw();
    } catch (error) {
      showNotification(extractErrorMessage(error));
    }
  };

  const filteredRequests = useMemo(() => {
    if (!withdrawRequestsData) return [];
    return withdrawRequestsData.data;
  }, [withdrawRequestsData]);

  const filteredFundingRequests = useMemo(() => {
    if (!fundingRequestsData) return [];
    return fundingRequestsData.data;
  }, [fundingRequestsData]);

  const filteredPortfolioRequests = useMemo(() => {
    const myRequests = portfolioRequestsData?.data || [];
    const pendingConfirmations = pendingConfirmationsData?.data || [];

    // Merge both sources, deduplicating by ID
    const seenIds = new Set<string>();
    return [...myRequests, ...pendingConfirmations].filter((pr) => {
      if (seenIds.has(pr.id)) return false;
      seenIds.add(pr.id);
      return true;
    });
  }, [portfolioRequestsData, pendingConfirmationsData]);

  return (
    <>
      <Card className="max-w-6xl mx-auto">
        <Card.Content className="p-6">
          {/* Account Selector */}
          <div className="mb-6">
            <Select
              value={selectedAccount}
              onChange={(key) => setSelectedAccount(key as string)}
              isDisabled={isLoadingAccounts}
              className="max-w-md"
            >
              <Label className="text-sm font-medium mb-2 block">Account</Label>
              <Select.Trigger>
                <Select.Value />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {activeTab === 'requests' && (
                    <ListBoxItem key="all" id="all">
                      All
                    </ListBoxItem>
                  )}
                  {isLoadingAccounts ? (
                    <ListBoxItem key="loading" id="loading">
                      Loading accounts...
                    </ListBoxItem>
                  ) : accounts.length === 0 ? (
                    <ListBoxItem key="none" id="none">
                      No accounts available
                    </ListBoxItem>
                  ) : (
                    accounts.map((account) => (
                      <ListBoxItem key={account.id} id={account.id}>
                        {account.id}
                        {account.name ? ` - ${account.name}` : ''}
                        {account.portfolio ? ` (${account.portfolio.riskLevel})` : ''}
                      </ListBoxItem>
                    ))
                  )}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          {/* Tabs */}
          <Tabs selectedKey={activeTab} onSelectionChange={(key) => setActiveTab(key as TabType)}>
            <Tabs.ListContainer>
              <Tabs.List>
                <Tabs.Tab id="funding">
                  Funding
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="withdraw">
                  Withdraw
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="requests">
                  View My Requests
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
            <Tabs.Panel id="funding">
              <FundingTab selectedAccount={selectedAccount} />
            </Tabs.Panel>
            <Tabs.Panel id="withdraw">
              <WithdrawTab
                selectedAccount={selectedAccount}
                withdrawType={withdrawType}
                setWithdrawType={setWithdrawType}
                withdrawAmount={withdrawAmount}
                setWithdrawAmount={setWithdrawAmount}
                liquidatePortfolio={liquidatePortfolio}
                setLiquidatePortfolio={setLiquidatePortfolio}
                onSubmit={handleSubmitWithdraw}
                isSubmitting={
                  createFundWithdrawalMutation.isPending ||
                  createInvestmentRedemptionMutation.isPending ||
                  submitWithdrawMutation.isPending
                }
              />
            </Tabs.Panel>
            <Tabs.Panel id="requests">
              <ViewRequestsTab
                requests={filteredRequests}
                fundingRequests={filteredFundingRequests}
                portfolioRequests={filteredPortfolioRequests}
                isLoading={
                  isLoadingRequests ||
                  isLoadingFundingRequests ||
                  isLoadingPortfolioRequests ||
                  isLoadingPendingConfirmations
                }
              />
            </Tabs.Panel>
          </Tabs>
        </Card.Content>
      </Card>

      {/* Notification Modal */}
      <NotificationModal {...notification} onClose={closeNotification} />
    </>
  );
}
