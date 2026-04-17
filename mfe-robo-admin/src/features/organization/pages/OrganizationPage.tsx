import { useState } from 'react';

import { Chip, Tab, TabList, TabPanel, Tabs } from '@heroui/react';
import { Building2, GitBranch, Plus, Tag, Users } from 'lucide-react';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { AgentFormModal } from '../components/AgentFormModal';
import { BranchFormModal } from '../components/BranchFormModal';
import { CompanyFormModal } from '../components/CompanyFormModal';
import { TrCodeFormModal } from '../components/TrCodeFormModal';
import {
  useAgents,
  useBranches,
  useCompanies,
  useCreateAgent,
  useCreateBranch,
  useCreateCompany,
  useCreateTrCode,
  useTrCodes,
} from '../hooks/useOrganization';
import type { Agent, Branch, Company, TrCode } from '../types/organization.types';

const statusColorMap: Record<string, 'success' | 'danger' | 'default'> = {
  active: 'success',
  inactive: 'danger',
};

/** Reusable add-button for organization tabs to reduce internal duplication. */
function AddButton({ label, onPress }: Readonly<{ label: string; onPress: () => void }>) {
  return (
    <PermissionGate permission="settings:manage">
      <Button color="primary" size="sm" startContent={<Plus size={16} />} onPress={onPress}>
        {label}
      </Button>
    </PermissionGate>
  );
}

const renderStatus = (v: unknown) => {
  const status = v as string;
  return (
    <Chip color={statusColorMap[status] ?? 'default'} variant="soft" size="sm">
      {status}
    </Chip>
  );
};

// Company columns
const companyColumns: Column<Company>[] = [
  { key: 'name', label: 'Name' },
  { key: 'shortName', label: 'Short Name', render: (v) => (v as string) ?? '-' },
  { key: 'status', label: 'Status', render: renderStatus },
];

// Branch columns
const branchColumns: Column<Branch>[] = [
  { key: 'name', label: 'Name' },
  { key: 'companyName', label: 'Company', render: (v) => (v as string) ?? '-' },
  { key: 'status', label: 'Status', render: renderStatus },
];

// Agent columns
const agentColumns: Column<Agent>[] = [
  { key: 'name', label: 'Name', render: (v) => (v as string) ?? '-' },
  { key: 'branchName', label: 'Branch', render: (v) => (v as string) ?? '-' },
  { key: 'tradeSource', label: 'Trade Source' },
];

// TR Code columns
const trCodeColumns: Column<TrCode>[] = [
  { key: 'code', label: 'Code' },
  { key: 'agentName', label: 'Agent', render: (v) => (v as string) ?? '-' },
];

export default function OrganizationPage() {
  const [activeTab, setActiveTab] = useState('companies');

  // Modal states
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);
  const [isTrCodeModalOpen, setIsTrCodeModalOpen] = useState(false);

  // Filters
  const [branchCompanyFilter, setBranchCompanyFilter] = useState('');
  const [agentBranchFilter, setAgentBranchFilter] = useState('');

  // Data queries
  const { data: companiesData, isLoading: isCompaniesLoading } = useCompanies();
  const { data: branchesData, isLoading: isBranchesLoading } = useBranches(
    branchCompanyFilter ? { companyId: branchCompanyFilter } : undefined,
  );
  const { data: agentsData, isLoading: isAgentsLoading } = useAgents(
    agentBranchFilter ? { branchId: agentBranchFilter } : undefined,
  );
  const { data: trCodesData, isLoading: isTrCodesLoading } = useTrCodes();

  // Mutations
  const createCompanyMutation = useCreateCompany();
  const createBranchMutation = useCreateBranch();
  const createAgentMutation = useCreateAgent();
  const createTrCodeMutation = useCreateTrCode();

  const companies = companiesData?.data ?? [];
  const branches = branchesData?.data ?? [];
  const agents = agentsData?.data ?? [];

  const companyFilterOptions = [
    { label: 'All', value: '' },
    ...companies.map((c) => ({ label: c.name, value: c.id })),
  ];

  const branchFilterOptions = [
    { label: 'All', value: '' },
    ...branches.map((b) => ({ label: b.name, value: b.id })),
  ];

  return (
    <div>
      <PageHeader
        title="Organization"
        description="Manage companies, branches, agents, and TR codes"
      />

      <Tabs
        selectedKey={activeTab}
        onSelectionChange={(key) => setActiveTab(key as string)}
        className="mb-6"
      >
        <TabList>
          <Tab id="companies">Companies</Tab>
          <Tab id="branches">Branches</Tab>
          <Tab id="agents">Agents</Tab>
          <Tab id="trCodes">TR Codes</Tab>
        </TabList>

        {/* Companies Tab */}
        <TabPanel id="companies">
          <div className="mt-4">
            <div className="flex justify-end mb-4">
              <AddButton label="Add Company" onPress={() => setIsCompanyModalOpen(true)} />
            </div>
            <DataTable<Company>
              columns={companyColumns}
              data={companies}
              isLoading={isCompaniesLoading}
              rowKey="id"
              emptyState={
                <EmptyState
                  icon={<Building2 />}
                  title="No companies"
                  description="Add a company to get started."
                />
              }
            />
          </div>
        </TabPanel>

        {/* Branches Tab */}
        <TabPanel id="branches">
          <div className="mt-4">
            <div className="flex items-end justify-between mb-4">
              <FilterBar
                filters={[
                  {
                    key: 'companyId',
                    label: 'Company',
                    type: 'select',
                    options: companyFilterOptions,
                  },
                ]}
                values={{ companyId: branchCompanyFilter }}
                onChange={(v) => setBranchCompanyFilter(v.companyId ?? '')}
              />
              <AddButton label="Add Branch" onPress={() => setIsBranchModalOpen(true)} />
            </div>
            <DataTable<Branch>
              columns={branchColumns}
              data={branches}
              isLoading={isBranchesLoading}
              rowKey="id"
              emptyState={
                <EmptyState
                  icon={<GitBranch />}
                  title="No branches"
                  description="Add a branch to get started."
                />
              }
            />
          </div>
        </TabPanel>

        {/* Agents Tab */}
        <TabPanel id="agents">
          <div className="mt-4">
            <div className="flex items-end justify-between mb-4">
              <FilterBar
                filters={[
                  {
                    key: 'branchId',
                    label: 'Branch',
                    type: 'select',
                    options: branchFilterOptions,
                  },
                ]}
                values={{ branchId: agentBranchFilter }}
                onChange={(v) => setAgentBranchFilter(v.branchId ?? '')}
              />
              <AddButton label="Add Agent" onPress={() => setIsAgentModalOpen(true)} />
            </div>
            <DataTable<Agent>
              columns={agentColumns}
              data={agents}
              isLoading={isAgentsLoading}
              rowKey="id"
              emptyState={
                <EmptyState
                  icon={<Users />}
                  title="No agents"
                  description="Add an agent to get started."
                />
              }
            />
          </div>
        </TabPanel>

        {/* TR Codes Tab */}
        <TabPanel id="trCodes">
          <div className="mt-4">
            <div className="flex justify-end mb-4">
              <AddButton label="Add TR Code" onPress={() => setIsTrCodeModalOpen(true)} />
            </div>
            <DataTable<TrCode>
              columns={trCodeColumns}
              data={trCodesData?.data ?? []}
              isLoading={isTrCodesLoading}
              rowKey="id"
              emptyState={
                <EmptyState
                  icon={<Tag />}
                  title="No TR codes"
                  description="Add a TR code to get started."
                />
              }
            />
          </div>
        </TabPanel>
      </Tabs>

      {/* Modals */}
      <CompanyFormModal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
        onSubmit={(data) =>
          createCompanyMutation.mutate(
            { name: data.name, shortName: data.shortName },
            { onSuccess: () => setIsCompanyModalOpen(false) },
          )
        }
        isSubmitting={createCompanyMutation.isPending}
      />

      <BranchFormModal
        isOpen={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        onSubmit={(data) =>
          createBranchMutation.mutate(
            { name: data.name, companyId: data.companyId },
            { onSuccess: () => setIsBranchModalOpen(false) },
          )
        }
        isSubmitting={createBranchMutation.isPending}
        companies={companies}
      />

      <AgentFormModal
        isOpen={isAgentModalOpen}
        onClose={() => setIsAgentModalOpen(false)}
        onSubmit={(data) =>
          createAgentMutation.mutate(
            {
              name: data.name,
              shortName: data.shortName,
              branchId: data.branchId,
              tradeSource: data.tradeSource,
            },
            { onSuccess: () => setIsAgentModalOpen(false) },
          )
        }
        isSubmitting={createAgentMutation.isPending}
        branches={branches}
      />

      <TrCodeFormModal
        isOpen={isTrCodeModalOpen}
        onClose={() => setIsTrCodeModalOpen(false)}
        onSubmit={(data) =>
          createTrCodeMutation.mutate(
            { code: data.code, agentId: data.agentId },
            { onSuccess: () => setIsTrCodeModalOpen(false) },
          )
        }
        isSubmitting={createTrCodeMutation.isPending}
        agents={agents}
      />
    </div>
  );
}
