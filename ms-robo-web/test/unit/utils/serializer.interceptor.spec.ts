import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of, lastValueFrom } from 'rxjs';
import { ResolvePromisesInterceptor } from '@shared/utils/serializer.interceptor';

describe('ResolvePromisesInterceptor', () => {
  let interceptor: ResolvePromisesInterceptor;
  let mockContext: ExecutionContext;
  let mockCallHandler: CallHandler;

  beforeEach(() => {
    interceptor = new ResolvePromisesInterceptor();
    mockContext = {} as ExecutionContext;
  });

  function createMockCallHandler(returnValue: unknown): CallHandler {
    return {
      handle: () => of(returnValue),
    };
  }

  describe('intercept', () => {
    it('should pass through primitive values', async () => {
      mockCallHandler = createMockCallHandler('hello');

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toBe('hello');
    });

    it('should resolve promises in response data', async () => {
      const data = {
        name: Promise.resolve('John'),
        age: 30,
      };
      mockCallHandler = createMockCallHandler(data);

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toEqual({
        name: 'John',
        age: 30,
      });
    });

    it('should resolve nested promises', async () => {
      const data = {
        user: {
          profile: {
            avatar: Promise.resolve('avatar-url'),
          },
        },
        items: [Promise.resolve(1), Promise.resolve(2)],
      };
      mockCallHandler = createMockCallHandler(data);

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toEqual({
        user: {
          profile: {
            avatar: 'avatar-url',
          },
        },
        items: [1, 2],
      });
    });

    it('should preserve Date objects', async () => {
      const date = new Date('2025-01-15');
      const data = { createdAt: date };
      mockCallHandler = createMockCallHandler(data);

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect((result as any).createdAt).toBe(date);
    });

    it('should handle arrays', async () => {
      const data = [Promise.resolve({ id: 1 }), Promise.resolve({ id: 2 })];
      mockCallHandler = createMockCallHandler(data);

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it('should handle null response', async () => {
      mockCallHandler = createMockCallHandler(null);

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toBeNull();
    });

    it('should handle empty object', async () => {
      mockCallHandler = createMockCallHandler({});

      const result$ = interceptor.intercept(mockContext, mockCallHandler);
      const result = await lastValueFrom(result$);

      expect(result).toEqual({});
    });
  });
});
