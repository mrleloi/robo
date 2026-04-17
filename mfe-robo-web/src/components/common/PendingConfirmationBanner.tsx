import { ROUTES } from '@/constants/routes';
import { useNavigate } from 'react-router';

import { usePendingConfirmations } from '@/hooks/portfolioRequests/usePortfolioRequestQueries';

export default function PendingConfirmationBanner() {
  const navigate = useNavigate();
  const { data } = usePendingConfirmations();

  const count = data?.total ?? 0;

  if (count === 0) return null;

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <svg
          className="h-5 w-5 text-yellow-600 shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
            clipRule="evenodd"
          />
        </svg>
        <span className="text-sm text-yellow-800">
          You have {count} pending portfolio change request{count !== 1 ? 's' : ''} from your
          advisor.
        </span>
      </div>
      <button
        onClick={() => navigate(`${ROUTES.REQUEST.WITHDRAW}?tab=requests`)}
        className="text-sm font-medium text-yellow-800 underline hover:text-yellow-900 whitespace-nowrap"
      >
        Review &amp; Respond
      </button>
    </div>
  );
}
