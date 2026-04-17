import deepResolvePromises from '@shared/utils/deep-resolver';

describe('deepResolvePromises', () => {
  describe('primitive values', () => {
    it('should return primitive string unchanged', async () => {
      const result = await deepResolvePromises('hello');
      expect(result).toBe('hello');
    });

    it('should return primitive number unchanged', async () => {
      const result = await deepResolvePromises(42);
      expect(result).toBe(42);
    });

    it('should return primitive boolean unchanged', async () => {
      const result = await deepResolvePromises(true);
      expect(result).toBe(true);
    });

    it('should return null unchanged', async () => {
      const result = await deepResolvePromises(null);
      expect(result).toBeNull();
    });

    it('should return undefined unchanged', async () => {
      const result = await deepResolvePromises(undefined);
      expect(result).toBeUndefined();
    });
  });

  describe('promises', () => {
    it('should resolve a simple promise', async () => {
      const promise = Promise.resolve('resolved value');
      const result = await deepResolvePromises(promise);
      expect(result).toBe('resolved value');
    });

    it('should resolve nested promises', async () => {
      const promise = Promise.resolve(Promise.resolve('deeply resolved'));
      const result = await deepResolvePromises(promise);
      expect(result).toBe('deeply resolved');
    });
  });

  describe('arrays', () => {
    it('should return array of primitives unchanged', async () => {
      const result = await deepResolvePromises([1, 2, 3]);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should resolve array of promises', async () => {
      const promises = [
        Promise.resolve(1),
        Promise.resolve(2),
        Promise.resolve(3),
      ];
      const result = await deepResolvePromises(promises);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should handle mixed array of values and promises', async () => {
      const mixed = [1, Promise.resolve(2), 'three', Promise.resolve('four')];
      const result = await deepResolvePromises(mixed);
      expect(result).toEqual([1, 2, 'three', 'four']);
    });

    it('should resolve nested arrays with promises', async () => {
      const nested = [[Promise.resolve(1)], [2, Promise.resolve(3)]];
      const result = await deepResolvePromises(nested);
      expect(result).toEqual([[1], [2, 3]]);
    });
  });

  describe('dates', () => {
    it('should return Date objects unchanged', async () => {
      const date = new Date('2025-01-15');
      const result = await deepResolvePromises(date);
      expect(result).toBe(date);
      expect(result).toBeInstanceOf(Date);
    });
  });

  describe('objects', () => {
    it('should return object with primitive values unchanged', async () => {
      const obj = { a: 1, b: 'two', c: true };
      const result = await deepResolvePromises(obj);
      expect(result).toEqual({ a: 1, b: 'two', c: true });
    });

    it('should resolve object with promise values', async () => {
      const obj = {
        a: Promise.resolve(1),
        b: Promise.resolve('two'),
      };
      const result = await deepResolvePromises(obj);
      expect(result).toEqual({ a: 1, b: 'two' });
    });

    it('should resolve nested objects with promises', async () => {
      const obj = {
        level1: {
          level2: Promise.resolve('deep value'),
          another: 42,
        },
        simple: Promise.resolve('simple'),
      };
      const result = await deepResolvePromises(obj);
      expect(result).toEqual({
        level1: {
          level2: 'deep value',
          another: 42,
        },
        simple: 'simple',
      });
    });

    it('should handle objects with array values containing promises', async () => {
      const obj = {
        items: [Promise.resolve(1), Promise.resolve(2)],
        name: Promise.resolve('test'),
      };
      const result = await deepResolvePromises(obj);
      expect(result).toEqual({
        items: [1, 2],
        name: 'test',
      });
    });

    it('should handle empty objects', async () => {
      const result = await deepResolvePromises({});
      expect(result).toEqual({});
    });
  });

  describe('complex scenarios', () => {
    it('should handle deeply nested structure with various types', async () => {
      const complex = {
        users: [
          {
            id: Promise.resolve(1),
            name: 'Alice',
            metadata: {
              createdAt: new Date('2025-01-01'),
              tags: [Promise.resolve('admin'), 'active'],
            },
          },
          {
            id: Promise.resolve(2),
            name: Promise.resolve('Bob'),
            metadata: {
              createdAt: Promise.resolve(new Date('2025-01-02')),
              tags: ['user'],
            },
          },
        ],
        total: Promise.resolve(2),
      };

      const result = await deepResolvePromises(complex);

      expect(result.users[0].id).toBe(1);
      expect(result.users[0].name).toBe('Alice');
      expect(result.users[0].metadata.createdAt).toBeInstanceOf(Date);
      expect(result.users[0].metadata.tags).toEqual(['admin', 'active']);
      expect(result.users[1].id).toBe(2);
      expect(result.users[1].name).toBe('Bob');
      expect(result.total).toBe(2);
    });
  });
});
