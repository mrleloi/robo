import { Card, CardContent } from '@heroui/react';
import {
  ArrowLeftRight,
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router';

import { PageHeader } from '../../../core/components/PageHeader';
import { REPORT_TYPES } from '../types/report.types';

const iconMap: Record<string, LucideIcon> = {
  Users,
  TrendingUp,
  BarChart3,
  ArrowLeftRight,
  PieChart,
};

export default function ReportsPage() {
  const navigate = useNavigate();

  const grouped = REPORT_TYPES.reduce(
    (acc, report) => {
      if (!acc[report.category]) acc[report.category] = [];
      acc[report.category].push(report);
      return acc;
    },
    {} as Record<string, typeof REPORT_TYPES>,
  );

  return (
    <div>
      <PageHeader title="Reports" description="Generate and view reports" />

      {Object.entries(grouped).map(([category, reports]) => (
        <div key={category} className="mb-8">
          <h2 className="text-lg font-semibold mb-4">{category}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reports.map((report) => {
              const Icon = iconMap[report.icon] ?? BarChart3;
              return (
                <Card
                  key={report.id}
                  onClick={() => navigate(`/reports/${report.id}`)}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                >
                  <CardContent className="flex flex-row items-start gap-4 p-5">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary shrink-0">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{report.name}</h3>
                      <p className="text-xs text-default-500 mt-1">{report.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
