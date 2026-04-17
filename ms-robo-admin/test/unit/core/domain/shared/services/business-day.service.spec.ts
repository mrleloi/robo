import { BusinessDayService } from '@core/domain/shared/services/business-day.service';

describe('BusinessDayService', () => {
  // SG public holidays for 2024 (sample)
  const sgHolidays2024: Date[] = [
    new Date('2024-01-01'), // New Year's Day
    new Date('2024-02-10'), // Chinese New Year (Sat)
    new Date('2024-02-12'), // Chinese New Year observed (Mon)
    new Date('2024-03-29'), // Good Friday
    new Date('2024-04-10'), // Hari Raya Puasa
    new Date('2024-05-01'), // Labour Day
    new Date('2024-05-22'), // Vesak Day
    new Date('2024-06-17'), // Hari Raya Haji
    new Date('2024-08-09'), // National Day
    new Date('2024-11-01'), // Deepavali
    new Date('2024-12-25'), // Christmas Day
  ];

  describe('isWeekend', () => {
    it('should return true for Saturday', () => {
      // 2024-01-06 is a Saturday
      const saturday = new Date('2024-01-06');
      expect(BusinessDayService.isWeekend(saturday)).toBe(true);
    });

    it('should return true for Sunday', () => {
      // 2024-01-07 is a Sunday
      const sunday = new Date('2024-01-07');
      expect(BusinessDayService.isWeekend(sunday)).toBe(true);
    });

    it('should return false for Monday', () => {
      // 2024-01-08 is a Monday
      const monday = new Date('2024-01-08');
      expect(BusinessDayService.isWeekend(monday)).toBe(false);
    });

    it('should return false for Friday', () => {
      // 2024-01-05 is a Friday
      const friday = new Date('2024-01-05');
      expect(BusinessDayService.isWeekend(friday)).toBe(false);
    });

    it('should return false for Wednesday', () => {
      // 2024-01-03 is a Wednesday
      const wednesday = new Date('2024-01-03');
      expect(BusinessDayService.isWeekend(wednesday)).toBe(false);
    });
  });

  describe('isBusinessDay', () => {
    it('should return true for a regular weekday with no holidays', () => {
      // 2024-01-08 is a Monday, not a holiday
      const date = new Date('2024-01-08');
      expect(BusinessDayService.isBusinessDay(date, sgHolidays2024)).toBe(true);
    });

    it('should return false for a weekend', () => {
      // 2024-01-06 is a Saturday
      const date = new Date('2024-01-06');
      expect(BusinessDayService.isBusinessDay(date, sgHolidays2024)).toBe(
        false,
      );
    });

    it('should return false for a public holiday on a weekday', () => {
      // 2024-03-29 is Good Friday (a Friday)
      const date = new Date('2024-03-29');
      expect(BusinessDayService.isBusinessDay(date, sgHolidays2024)).toBe(
        false,
      );
    });

    it('should return true for a weekday not in the holiday list', () => {
      // 2024-03-28 is a Thursday, not a holiday
      const date = new Date('2024-03-28');
      expect(BusinessDayService.isBusinessDay(date, sgHolidays2024)).toBe(true);
    });

    it('should return true for a weekday with empty holidays', () => {
      const date = new Date('2024-01-08');
      expect(BusinessDayService.isBusinessDay(date, [])).toBe(true);
    });

    it('should return false for New Years Day', () => {
      // 2024-01-01 is a Monday and a public holiday
      const date = new Date('2024-01-01');
      expect(BusinessDayService.isBusinessDay(date, sgHolidays2024)).toBe(
        false,
      );
    });
  });

  describe('getLastBusinessDay', () => {
    it('should return the same date if it is a business day', () => {
      // 2024-01-31 is a Wednesday (not a holiday)
      const date = new Date('2024-01-31');
      const result = BusinessDayService.getLastBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(31);
      expect(result.getMonth()).toBe(0); // January
    });

    it('should skip weekends backwards', () => {
      // 2024-01-07 is a Sunday -> should go back to Friday Jan 5
      const date = new Date('2024-01-07');
      const result = BusinessDayService.getLastBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(5);
      expect(result.getDay()).toBe(5); // Friday
    });

    it('should skip Saturday backwards to Friday', () => {
      // 2024-01-06 is a Saturday -> should go back to Friday Jan 5
      const date = new Date('2024-01-06');
      const result = BusinessDayService.getLastBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(5);
    });

    it('should skip both weekends and holidays', () => {
      // 2024-02-12 is Mon (CNY observed holiday)
      // 2024-02-11 is Sun
      // 2024-02-10 is Sat (also CNY)
      // -> should go back to Friday 2024-02-09
      const date = new Date('2024-02-12');
      const result = BusinessDayService.getLastBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(9);
      expect(result.getMonth()).toBe(1); // February
      expect(result.getDay()).toBe(5); // Friday
    });
  });

  describe('getNextBusinessDay', () => {
    it('should return the same date if it is a business day', () => {
      const date = new Date('2024-01-08'); // Monday
      const result = BusinessDayService.getNextBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(8);
    });

    it('should skip weekends forward', () => {
      // 2024-01-06 is Saturday -> should go to Monday Jan 8
      const date = new Date('2024-01-06');
      const result = BusinessDayService.getNextBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(8);
      expect(result.getDay()).toBe(1); // Monday
    });

    it('should skip holidays and weekends forward', () => {
      // 2024-03-29 is Good Friday (holiday)
      // 2024-03-30 is Saturday
      // 2024-03-31 is Sunday
      // -> should go to Monday 2024-04-01
      const date = new Date('2024-03-29');
      const result = BusinessDayService.getNextBusinessDay(
        date,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(1);
      expect(result.getMonth()).toBe(3); // April
      expect(result.getDay()).toBe(1); // Monday
    });
  });

  describe('getLastDayOfMonth', () => {
    it('should return Jan 31 for January', () => {
      const result = BusinessDayService.getLastDayOfMonth(2024, 0);
      expect(result.getDate()).toBe(31);
    });

    it('should return Feb 29 for leap year', () => {
      const result = BusinessDayService.getLastDayOfMonth(2024, 1);
      expect(result.getDate()).toBe(29);
    });

    it('should return Feb 28 for non-leap year', () => {
      const result = BusinessDayService.getLastDayOfMonth(2023, 1);
      expect(result.getDate()).toBe(28);
    });

    it('should return Apr 30 for April', () => {
      const result = BusinessDayService.getLastDayOfMonth(2024, 3);
      expect(result.getDate()).toBe(30);
    });

    it('should return Dec 31 for December', () => {
      const result = BusinessDayService.getLastDayOfMonth(2024, 11);
      expect(result.getDate()).toBe(31);
    });
  });

  describe('getLastBusinessDayOfMonth', () => {
    it('should return Jan 31 when it falls on Wednesday', () => {
      // 2024-01-31 is a Wednesday, not a holiday
      const result = BusinessDayService.getLastBusinessDayOfMonth(
        2024,
        0,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(31);
      expect(result.getMonth()).toBe(0);
    });

    it('should skip weekend at month end', () => {
      // March 2024: 31st is Sunday, 30th is Saturday
      // -> last business day is Friday 29th, BUT 29th is Good Friday
      // -> last business day is Thursday 28th
      const result = BusinessDayService.getLastBusinessDayOfMonth(
        2024,
        2,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(28);
      expect(result.getMonth()).toBe(2); // March
      expect(result.getDay()).toBe(4); // Thursday
    });

    it('should handle February in leap year', () => {
      // Feb 2024: 29th is a Thursday, not a holiday
      const result = BusinessDayService.getLastBusinessDayOfMonth(
        2024,
        1,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(29);
      expect(result.getMonth()).toBe(1);
    });

    it('should handle month ending on Saturday', () => {
      // June 2024: 30th is a Sunday, 29th is Saturday
      // -> Friday June 28
      const result = BusinessDayService.getLastBusinessDayOfMonth(
        2024,
        5,
        sgHolidays2024,
      );
      expect(result.getDate()).toBe(28);
      expect(result.getDay()).toBe(5); // Friday
    });

    it('should work with empty holidays list', () => {
      // March 2024: 31st is Sunday, 30th is Saturday
      // No holidays -> Friday 29th
      const result = BusinessDayService.getLastBusinessDayOfMonth(2024, 2, []);
      expect(result.getDate()).toBe(29);
      expect(result.getDay()).toBe(5); // Friday
    });
  });
});
