/**
 * Singapore public holidays 2025-2026.
 * Source: Ministry of Manpower (MOM) Singapore gazetted public holidays.
 *
 * When a public holiday falls on a Sunday, the following Monday is a public
 * holiday (observed). These observed dates are included where applicable.
 */
export const publicHolidaySeedData: {
  date: string;
  name: string;
  year: number;
}[] = [
  // ===== 2025 =====
  { date: '2025-01-01', name: "New Year's Day", year: 2025 },
  { date: '2025-01-29', name: 'Chinese New Year (Day 1)', year: 2025 },
  { date: '2025-01-30', name: 'Chinese New Year (Day 2)', year: 2025 },
  { date: '2025-03-31', name: 'Hari Raya Puasa', year: 2025 },
  { date: '2025-04-18', name: 'Good Friday', year: 2025 },
  { date: '2025-05-01', name: 'Labour Day', year: 2025 },
  { date: '2025-05-12', name: 'Vesak Day', year: 2025 },
  { date: '2025-06-07', name: 'Hari Raya Haji', year: 2025 },
  { date: '2025-08-09', name: 'National Day', year: 2025 },
  { date: '2025-10-20', name: 'Deepavali (observed)', year: 2025 },
  { date: '2025-12-25', name: 'Christmas Day', year: 2025 },

  // ===== 2026 =====
  { date: '2026-01-01', name: "New Year's Day", year: 2026 },
  { date: '2026-02-17', name: 'Chinese New Year (Day 1)', year: 2026 },
  { date: '2026-02-18', name: 'Chinese New Year (Day 2)', year: 2026 },
  { date: '2026-03-20', name: 'Hari Raya Puasa', year: 2026 },
  { date: '2026-04-03', name: 'Good Friday', year: 2026 },
  { date: '2026-05-01', name: 'Labour Day', year: 2026 },
  { date: '2026-05-31', name: 'Vesak Day (observed)', year: 2026 },
  { date: '2026-05-27', name: 'Hari Raya Haji', year: 2026 },
  { date: '2026-08-10', name: 'National Day (observed)', year: 2026 },
  { date: '2026-11-08', name: 'Deepavali (observed)', year: 2026 },
  { date: '2026-12-25', name: 'Christmas Day', year: 2026 },
];
