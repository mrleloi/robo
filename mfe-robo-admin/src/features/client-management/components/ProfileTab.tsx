import { Card, CardContent, CardHeader, Chip } from '@heroui/react';

import type { Client } from '../types/client.types';

interface ProfileTabProps {
  readonly client: Client;
}

function InfoItem({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | null | undefined;
}) {
  return (
    <div>
      <dt className="text-sm font-medium text-default-500">{label}</dt>
      <dd className="mt-1 text-sm text-foreground">{value ?? '-'}</dd>
    </div>
  );
}

export function ProfileTab({ client }: ProfileTabProps) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Personal Information</h3>
        <Chip color={client.status === 'active' ? 'success' : 'default'} variant="soft" size="sm">
          {client.status}
        </Chip>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <InfoItem label="Full Name" value={client.name} />
          <InfoItem label="Short Name" value={client.shortName} />
          <InfoItem label="NRIC" value={client.nric} />
          <InfoItem label="Gender" value={client.gender} />
          <InfoItem
            label="Date of Birth"
            value={client.dateOfBirth ? new Date(client.dateOfBirth).toLocaleDateString() : null}
          />
          <InfoItem label="Status" value={client.status} />
          <InfoItem label="Created At" value={new Date(client.createdAt).toLocaleDateString()} />
          <InfoItem label="Updated At" value={new Date(client.updatedAt).toLocaleDateString()} />
        </dl>
      </CardContent>
    </Card>
  );
}
