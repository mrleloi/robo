import {
  RiskProfile,
  RiskProfileType,
} from '@core/domain/questionnaire/value-objects/risk-profile.vo';

describe('RiskProfile Value Object', () => {
  describe('fromScore', () => {
    it('should create AGGRESSIVE profile for score 0-30', () => {
      const profile = RiskProfile.fromScore(0);
      expect(profile.type).toBe(RiskProfileType.AGGRESSIVE);

      const profile25 = RiskProfile.fromScore(25);
      expect(profile25.type).toBe(RiskProfileType.AGGRESSIVE);

      const profile30 = RiskProfile.fromScore(30);
      expect(profile30.type).toBe(RiskProfileType.AGGRESSIVE);
    });

    it('should create BALANCED profile for score 31-47', () => {
      const profile31 = RiskProfile.fromScore(31);
      expect(profile31.type).toBe(RiskProfileType.BALANCED);

      const profile40 = RiskProfile.fromScore(40);
      expect(profile40.type).toBe(RiskProfileType.BALANCED);

      const profile47 = RiskProfile.fromScore(47);
      expect(profile47.type).toBe(RiskProfileType.BALANCED);
    });

    it('should create CONSERVATIVE profile for score 48+', () => {
      const profile48 = RiskProfile.fromScore(48);
      expect(profile48.type).toBe(RiskProfileType.CONSERVATIVE);

      const profile60 = RiskProfile.fromScore(60);
      expect(profile60.type).toBe(RiskProfileType.CONSERVATIVE);

      const profile100 = RiskProfile.fromScore(100);
      expect(profile100.type).toBe(RiskProfileType.CONSERVATIVE);
    });

    it('should set isOverridden to false', () => {
      const profile = RiskProfile.fromScore(25);
      expect(profile.isOverridden).toBe(false);
    });

    it('should store the score', () => {
      const profile = RiskProfile.fromScore(35);
      expect(profile.score).toBe(35);
    });
  });

  describe('createOverriddenConservative', () => {
    it('should create CONSERVATIVE profile regardless of score', () => {
      const profile = RiskProfile.createOverriddenConservative(10);
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
    });

    it('should set isOverridden to true', () => {
      const profile = RiskProfile.createOverriddenConservative(10);
      expect(profile.isOverridden).toBe(true);
    });

    it('should preserve original score', () => {
      const profile = RiskProfile.createOverriddenConservative(25);
      expect(profile.score).toBe(25);
    });
  });

  describe('name', () => {
    it('should return Aggressive for AGGRESSIVE type', () => {
      const profile = RiskProfile.fromScore(20);
      expect(profile.name).toBe('Aggressive');
    });

    it('should return Balanced for BALANCED type', () => {
      const profile = RiskProfile.fromScore(40);
      expect(profile.name).toBe('Balanced');
    });

    it('should return Conservative for CONSERVATIVE type', () => {
      const profile = RiskProfile.fromScore(50);
      expect(profile.name).toBe('Conservative');
    });
  });

  describe('description', () => {
    it('should return description for each profile type', () => {
      const aggressive = RiskProfile.fromScore(20);
      expect(aggressive.description).toContain('higher risks');

      const balanced = RiskProfile.fromScore(40);
      expect(balanced.description).toContain('mixture of capital growth');

      const conservative = RiskProfile.fromScore(50);
      expect(conservative.description).toContain('capital preservation');
    });
  });

  describe('static score check methods', () => {
    describe('isAggressiveScore', () => {
      it('should return true for scores <= 30', () => {
        expect(RiskProfile.isAggressiveScore(0)).toBe(true);
        expect(RiskProfile.isAggressiveScore(30)).toBe(true);
      });

      it('should return false for scores > 30', () => {
        expect(RiskProfile.isAggressiveScore(31)).toBe(false);
        expect(RiskProfile.isAggressiveScore(50)).toBe(false);
      });
    });

    describe('isBalancedScore', () => {
      it('should return true for scores 31-47', () => {
        expect(RiskProfile.isBalancedScore(31)).toBe(true);
        expect(RiskProfile.isBalancedScore(40)).toBe(true);
        expect(RiskProfile.isBalancedScore(47)).toBe(true);
      });

      it('should return false for scores outside 31-47', () => {
        expect(RiskProfile.isBalancedScore(30)).toBe(false);
        expect(RiskProfile.isBalancedScore(48)).toBe(false);
      });
    });

    describe('isConservativeScore', () => {
      it('should return true for scores > 47', () => {
        expect(RiskProfile.isConservativeScore(48)).toBe(true);
        expect(RiskProfile.isConservativeScore(100)).toBe(true);
      });

      it('should return false for scores <= 47', () => {
        expect(RiskProfile.isConservativeScore(47)).toBe(false);
        expect(RiskProfile.isConservativeScore(30)).toBe(false);
      });
    });
  });
});
