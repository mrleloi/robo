/**
 * BusinessDayService
 *
 * Pure domain service for business day calculations.
 * Determines whether a date is a business day by excluding
 * weekends (Saturday/Sunday) and public holidays.
 *
 * Aligns with the weekend-skipping logic in
 * OrderValidationService.calculateSettlementDate.
 */
export class BusinessDayService {
  /**
   * Check if a date falls on a weekend (Saturday or Sunday).
   */
  static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6;
  }

  /**
   * Check if a date is a business day (not a weekend
   * and not in the provided holidays list).
   */
  static isBusinessDay(date: Date, holidays: Date[]): boolean {
    if (BusinessDayService.isWeekend(date)) {
      return false;
    }

    return !BusinessDayService.isHoliday(date, holidays);
  }

  /**
   * Get the last business day on or before the given date.
   * Walks backwards from the date until a business day is found.
   */
  static getLastBusinessDay(date: Date, holidays: Date[]): Date {
    const result = new Date(date);
    // Safety limit to avoid infinite loops
    const maxIterations = 30;
    let iterations = 0;

    while (
      !BusinessDayService.isBusinessDay(result, holidays) &&
      iterations < maxIterations
    ) {
      result.setDate(result.getDate() - 1);
      iterations++;
    }

    return result;
  }

  /**
   * Get the next business day on or after the given date.
   * Walks forward from the date until a business day is found.
   */
  static getNextBusinessDay(date: Date, holidays: Date[]): Date {
    const result = new Date(date);
    const maxIterations = 30;
    let iterations = 0;

    while (
      !BusinessDayService.isBusinessDay(result, holidays) &&
      iterations < maxIterations
    ) {
      result.setDate(result.getDate() + 1);
      iterations++;
    }

    return result;
  }

  /**
   * Get the last calendar day of the given month.
   */
  static getLastDayOfMonth(year: number, month: number): Date {
    // month is 0-based; day 0 of next month = last day of this month
    return new Date(year, month + 1, 0);
  }

  /**
   * Get the last business day of the given month/year.
   */
  static getLastBusinessDayOfMonth(
    year: number,
    month: number,
    holidays: Date[],
  ): Date {
    const lastDay = BusinessDayService.getLastDayOfMonth(year, month);
    return BusinessDayService.getLastBusinessDay(lastDay, holidays);
  }

  /**
   * Check if a date matches any holiday in the list
   * (date-only comparison, ignoring time).
   */
  private static isHoliday(date: Date, holidays: Date[]): boolean {
    const dateStr = BusinessDayService.toDateString(date);
    return holidays.some((h) => BusinessDayService.toDateString(h) === dateStr);
  }

  /**
   * Normalize a Date to a YYYY-MM-DD string for date-only comparison.
   */
  private static toDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
