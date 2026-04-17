import { JwtAuthGuard } from '@presentation/http/shared/guards/jwt-auth.guard';
import { IS_PUBLIC_KEY } from '@presentation/http/shared/decorators';
import {
  setupGuardTest,
  GuardTestSetup,
  expectMetadataCheck,
} from '@test/helpers/guard-test-utils';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let setup: GuardTestSetup;

  beforeEach(() => {
    setup = setupGuardTest();
    guard = new JwtAuthGuard(setup.reflector);
  });

  describe('canActivate', () => {
    it('should return true for public routes', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: 'admin' },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(true);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
      expectMetadataCheck(setup.reflector, IS_PUBLIC_KEY, context);
    });

    it('should call super.canActivate for non-public routes', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: 'admin' },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(false);

      // Spy on the parent class canActivate
      const superCanActivateSpy = jest
        .spyOn(
          Object.getPrototypeOf(Object.getPrototypeOf(guard)),
          'canActivate',
        )
        .mockReturnValue(true);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
      expect(superCanActivateSpy).toHaveBeenCalledWith(context);

      superCanActivateSpy.mockRestore();
    });

    it('should call super.canActivate when isPublic is undefined', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: 'admin' },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(undefined);

      const superCanActivateSpy = jest
        .spyOn(
          Object.getPrototypeOf(Object.getPrototypeOf(guard)),
          'canActivate',
        )
        .mockReturnValue(true);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
      expect(superCanActivateSpy).toHaveBeenCalledWith(context);

      superCanActivateSpy.mockRestore();
    });

    it('should check both handler and class for public metadata', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: 'admin' },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(true);

      // Act
      guard.canActivate(context);

      // Assert
      expect(setup.reflector.getAllAndOverride).toHaveBeenCalledWith(
        IS_PUBLIC_KEY,
        expect.arrayContaining([
          expect.any(Function), // handler
          expect.any(Function), // class
        ]),
      );
    });
  });
});
