import {
  RiskProfile,
  RiskProfileType,
} from '@core/domain/questionnaire/value-objects/risk-profile.vo';

describe('RiskProfile', () => {
  describe('fromScore', () => {
    it('should create Aggressive profile for score <= 30', () => {
      // Act
      const profile = RiskProfile.fromScore(25);

      // Assert
      expect(profile.type).toBe(RiskProfileType.AGGRESSIVE);
      expect(profile.score).toBe(25);
      expect(profile.isOverridden).toBe(false);
    });

    it('should create Aggressive profile for score exactly 30', () => {
      // Act
      const profile = RiskProfile.fromScore(30);

      // Assert
      expect(profile.type).toBe(RiskProfileType.AGGRESSIVE);
    });

    it('should create Balanced profile for score 31-47', () => {
      // Act
      const profile = RiskProfile.fromScore(40);

      // Assert
      expect(profile.type).toBe(RiskProfileType.BALANCED);
      expect(profile.score).toBe(40);
      expect(profile.isOverridden).toBe(false);
    });

    it('should create Balanced profile for score exactly 31', () => {
      // Act
      const profile = RiskProfile.fromScore(31);

      // Assert
      expect(profile.type).toBe(RiskProfileType.BALANCED);
    });

    it('should create Balanced profile for score exactly 47', () => {
      // Act
      const profile = RiskProfile.fromScore(47);

      // Assert
      expect(profile.type).toBe(RiskProfileType.BALANCED);
    });

    it('should create Conservative profile for score >= 48', () => {
      // Act
      const profile = RiskProfile.fromScore(50);

      // Assert
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(profile.score).toBe(50);
      expect(profile.isOverridden).toBe(false);
    });

    it('should create Conservative profile for score exactly 48', () => {
      // Act
      const profile = RiskProfile.fromScore(48);

      // Assert
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
    });
  });

  describe('createOverriddenConservative', () => {
    it('should create Conservative profile with isOverridden true', () => {
      // Act
      const profile = RiskProfile.createOverriddenConservative(25);

      // Assert
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(profile.score).toBe(25);
      expect(profile.isOverridden).toBe(true);
    });

    it('should preserve original score regardless of what it would normally map to', () => {
      // Act - original score would be Aggressive
      const profile = RiskProfile.createOverriddenConservative(20);

      // Assert
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(profile.score).toBe(20);
    });
  });

  describe('name getter', () => {
    it('should return "Aggressive" for Aggressive profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(25);

      // Act & Assert
      expect(profile.name).toBe('Aggressive');
    });

    it('should return "Balanced" for Balanced profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(40);

      // Act & Assert
      expect(profile.name).toBe('Balanced');
    });

    it('should return "Conservative" for Conservative profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(50);

      // Act & Assert
      expect(profile.name).toBe('Conservative');
    });
  });

  describe('description getter', () => {
    it('should return appropriate description for Aggressive profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(25);

      // Act
      const description = profile.description;

      // Assert
      expect(description).toContain('Aggressive Investor');
      expect(description).toContain('higher risks');
      expect(description).toContain('speculative trading');
    });

    it('should return appropriate description for Balanced profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(40);

      // Act
      const description = profile.description;

      // Assert
      expect(description).toContain('Balanced Investor');
      expect(description).toContain('mixture of capital growth');
      expect(description).toContain('moderate amounts of risk');
    });

    it('should return appropriate description for Conservative profile', () => {
      // Arrange
      const profile = RiskProfile.fromScore(50);

      // Act
      const description = profile.description;

      // Assert
      expect(description).toContain('Conservative Investor');
      expect(description).toContain('capital preservation');
      expect(description).toContain('fixed deposits');
    });
  });

  describe('isAggressiveScore', () => {
    it('should return true for score <= 30', () => {
      expect(RiskProfile.isAggressiveScore(25)).toBe(true);
      expect(RiskProfile.isAggressiveScore(30)).toBe(true);
      expect(RiskProfile.isAggressiveScore(0)).toBe(true);
    });

    it('should return false for score > 30', () => {
      expect(RiskProfile.isAggressiveScore(31)).toBe(false);
      expect(RiskProfile.isAggressiveScore(40)).toBe(false);
      expect(RiskProfile.isAggressiveScore(50)).toBe(false);
    });
  });

  describe('isBalancedScore', () => {
    it('should return true for score 31-47', () => {
      expect(RiskProfile.isBalancedScore(31)).toBe(true);
      expect(RiskProfile.isBalancedScore(40)).toBe(true);
      expect(RiskProfile.isBalancedScore(47)).toBe(true);
    });

    it('should return false for score <= 30', () => {
      expect(RiskProfile.isBalancedScore(30)).toBe(false);
      expect(RiskProfile.isBalancedScore(25)).toBe(false);
    });

    it('should return false for score > 47', () => {
      expect(RiskProfile.isBalancedScore(48)).toBe(false);
      expect(RiskProfile.isBalancedScore(50)).toBe(false);
    });
  });

  describe('isConservativeScore', () => {
    it('should return true for score > 47', () => {
      expect(RiskProfile.isConservativeScore(48)).toBe(true);
      expect(RiskProfile.isConservativeScore(50)).toBe(true);
      expect(RiskProfile.isConservativeScore(100)).toBe(true);
    });

    it('should return false for score <= 47', () => {
      expect(RiskProfile.isConservativeScore(47)).toBe(false);
      expect(RiskProfile.isConservativeScore(40)).toBe(false);
      expect(RiskProfile.isConservativeScore(30)).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should handle negative scores as Aggressive', () => {
      const profile = RiskProfile.fromScore(-5);
      expect(profile.type).toBe(RiskProfileType.AGGRESSIVE);
    });

    it('should handle very high scores as Conservative', () => {
      const profile = RiskProfile.fromScore(1000);
      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
    });
  });
});
