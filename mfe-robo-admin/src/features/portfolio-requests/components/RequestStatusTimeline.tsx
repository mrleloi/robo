import { CheckCircle2, Circle, XCircle } from 'lucide-react';

import type { PortfolioRequestStatus } from '../types/portfolio-request.types';

interface TimelineStep {
  label: string;
  status: 'completed' | 'current' | 'upcoming' | 'rejected' | 'cancelled';
}

function getTimelineSteps(status: PortfolioRequestStatus): TimelineStep[] {
  const steps: { label: string; key: PortfolioRequestStatus }[] = [
    { label: 'Pending Confirmation', key: 'pending_user_confirmation' },
    { label: 'Pending Approval', key: 'pending_approval' },
    { label: 'Approved', key: 'approved' },
  ];

  if (status === 'rejected') {
    return steps.map((step) => {
      if (step.key === 'pending_user_confirmation')
        return { ...step, status: 'completed' as const };
      if (step.key === 'pending_approval') return { ...step, status: 'completed' as const };
      if (step.key === 'approved') return { label: 'Rejected', status: 'rejected' as const };
      return { ...step, status: 'upcoming' as const };
    });
  }

  if (status === 'cancelled') {
    return steps.map((step) => ({
      ...step,
      status: 'cancelled' as const,
    }));
  }

  const statusOrder: PortfolioRequestStatus[] = [
    'pending_user_confirmation',
    'pending_approval',
    'approved',
  ];
  // Backward compat: completed/processing records show all steps as completed
  const effectiveStatus = status === 'completed' || status === 'processing' ? 'approved' : status;
  const currentIndex = statusOrder.indexOf(effectiveStatus);

  return steps.map((step, index) => {
    if (index < currentIndex) return { ...step, status: 'completed' as const };
    if (index === currentIndex) return { ...step, status: 'current' as const };
    return { ...step, status: 'upcoming' as const };
  });
}

function StepIcon({ status }: { readonly status: TimelineStep['status'] }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 size={20} className="text-success" />;
    case 'current':
      return <Circle size={20} className="text-primary fill-primary" />;
    case 'rejected':
      return <XCircle size={20} className="text-danger" />;
    case 'cancelled':
      return <XCircle size={20} className="text-default-400" />;
    default:
      return <Circle size={20} className="text-default-300" />;
  }
}

function getStepTextClass(status: TimelineStep['status']): string {
  switch (status) {
    case 'current':
      return 'font-semibold text-primary';
    case 'rejected':
      return 'font-semibold text-danger';
    case 'completed':
      return 'text-foreground';
    default:
      return 'text-default-400';
  }
}

interface RequestStatusTimelineProps {
  readonly status: PortfolioRequestStatus;
}

export function RequestStatusTimeline({ status }: RequestStatusTimelineProps) {
  const steps = getTimelineSteps(status);

  return (
    <div className="flex flex-col gap-0">
      {steps.map((step, index) => (
        <div key={step.label} className="flex items-start gap-3">
          <div className="flex flex-col items-center">
            <StepIcon status={step.status} />
            {index < steps.length - 1 && (
              <div
                className={`w-0.5 h-8 ${
                  step.status === 'completed' ? 'bg-success' : 'bg-default-200'
                }`}
              />
            )}
          </div>
          <span className={`text-sm pt-0.5 ${getStepTextClass(step.status)}`}>{step.label}</span>
        </div>
      ))}
    </div>
  );
}
