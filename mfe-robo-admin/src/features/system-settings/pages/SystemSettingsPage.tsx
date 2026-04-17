import { Tab, TabList, TabPanel, Tabs } from '@heroui/react';

import { PageHeader } from '../../../core/components/PageHeader';
import { AuditLogTab } from '../components/AuditLogTab';
import { ChangePasswordTab } from '../components/ChangePasswordTab';
import { ParametersTab } from '../components/ParametersTab';

export default function SystemSettingsPage() {
  return (
    <div>
      <PageHeader title="System Settings" description="Manage system parameters and settings" />

      <Tabs aria-label="System settings tabs">
        <TabList>
          <Tab id="parameters">Parameters</Tab>
          <Tab id="audit-log">Audit Log</Tab>
          <Tab id="change-password">Change Password</Tab>
        </TabList>
        <TabPanel id="parameters" className="pt-4">
          <ParametersTab />
        </TabPanel>
        <TabPanel id="audit-log" className="pt-4">
          <AuditLogTab />
        </TabPanel>
        <TabPanel id="change-password" className="pt-4">
          <ChangePasswordTab />
        </TabPanel>
      </Tabs>
    </div>
  );
}
