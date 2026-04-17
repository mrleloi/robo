import type { ReactNode } from 'react';

import { LoadingState } from './LoadingState';
import { PageHeader } from './PageHeader';

interface Breadcrumb {
  label: string;
  path?: string;
}

interface DetailPageShellProps {
  readonly isLoading: boolean;
  readonly notFound: boolean;
  /** Title when data is loaded */
  readonly title: string;
  /** Back breadcrumb label and path */
  readonly backLabel: string;
  readonly backPath: string;
  /** Detail breadcrumb label once loaded */
  readonly detailLabel?: string;
  /** Not found message text */
  readonly notFoundMessage: string;
  /** Header actions (buttons etc.) */
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}

export function DetailPageShell({
  isLoading,
  notFound,
  title,
  backLabel,
  backPath,
  detailLabel,
  notFoundMessage,
  actions,
  children,
}: DetailPageShellProps) {
  const backBreadcrumb: Breadcrumb = { label: backLabel, path: backPath };

  if (isLoading) {
    return (
      <div>
        <PageHeader title={title} breadcrumbs={[backBreadcrumb, { label: 'Loading...' }]} />
        <LoadingState type="detail" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <PageHeader title="Not Found" breadcrumbs={[backBreadcrumb, { label: 'Not Found' }]} />
        <p className="text-default-500">{notFoundMessage}</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={title}
        breadcrumbs={[backBreadcrumb, { label: detailLabel ?? title }]}
        actions={actions}
      />
      {children}
    </div>
  );
}
