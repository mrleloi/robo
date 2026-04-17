import deepResolvePromises from '@shared/utils/deep-resolver';

describe('deepResolvePromises', () => {
  describe('primitive values', () => {
    it('should return the same primitive string', async () => {
      const result = await deepResolvePromises('hello');
      expect(result).toBe('hello');
    });

    it('should return the same primitive number', async () => {
      const result = await deepResolvePromises(42);
      expect(result).toBe(42);
    });

    it('should return the same boolean', async () => {
      const result = await deepResolvePromises(true);
      expect(result).toBe(true);
    });

    it('should return null as is', async () => {
      const result = await deepResolvePromises(null);
      expect(result).toBeNull();
    });

    it('should return undefined as is', async () => {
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

    it('should resolve a promise that resolves to an object', async () => {
      const promise = Promise.resolve({ name: 'test' });
      const result = await deepResolvePromises(promise);
      expect(result).toEqual({ name: 'test' });
    });
  });

  describe('arrays', () => {
    it('should resolve an array of primitives', async () => {
      const input = [1, 2, 3];
      const result = await deepResolvePromises(input);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should resolve an array of promises', async () => {
      const input = [
        Promise.resolve(1),
        Promise.resolve(2),
        Promise.resolve(3),
      ];
      const result = await deepResolvePromises(input);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should resolve mixed array of values and promises', async () => {
      const input = [1, Promise.resolve(2), 'three'];
      const result = await deepResolvePromises(input);
      expect(result).toEqual([1, 2, 'three']);
    });

    it('should resolve nested arrays', async () => {
      const input = [
        [1, 2],
        [Promise.resolve(3), 4],
      ];
      const result = await deepResolvePromises(input);
      expect(result).toEqual([
        [1, 2],
        [3, 4],
      ]);
    });
  });

  describe('objects', () => {
    it('should resolve a simple object', async () => {
      const input = { name: 'test', value: 42 };
      const result = await deepResolvePromises(input);
      expect(result).toEqual({ name: 'test', value: 42 });
    });

    it('should resolve an object with promise values', async () => {
      const input = {
        name: Promise.resolve('test'),
        value: Promise.resolve(42),
      };
      const result = await deepResolvePromises(input);
      expect(result).toEqual({ name: 'test', value: 42 });
    });

    it('should resolve nested objects', async () => {
      const input = {
        level1: {
          level2: {
            value: Promise.resolve('deep'),
          },
        },
      };
      const result = await deepResolvePromises(input);
      expect(result).toEqual({
        level1: {
          level2: {
            value: 'deep',
          },
        },
      });
    });

    it('should resolve objects with arrays', async () => {
      const input = {
        items: [Promise.resolve(1), Promise.resolve(2)],
      };
      const result = await deepResolvePromises(input);
      expect(result).toEqual({ items: [1, 2] });
    });
  });

  describe('Date objects', () => {
    it('should preserve Date objects', async () => {
      const date = new Date('2024-01-01');
      const result = await deepResolvePromises(date);
      expect(result).toBeInstanceOf(Date);
      expect(result).toEqual(date);
    });

    it('should preserve Date objects inside objects', async () => {
      const date = new Date('2024-01-01');
      const input = {
        createdAt: date,
        name: Promise.resolve('test'),
      };
      const result = await deepResolvePromises(input);
      expect(result).toEqual({
        createdAt: date,
        name: 'test',
      });
    });
  });

  describe('complex nested structures', () => {
    it('should handle complex deeply nested structures', async () => {
      const input = {
        users: [
          {
            name: Promise.resolve('John'),
            details: {
              age: Promise.resolve(30),
              address: {
                city: 'New York',
                zip: Promise.resolve('10001'),
              },
            },
          },
        ],
        metadata: {
          createdAt: new Date('2024-01-01'),
          version: Promise.resolve(1),
        },
      };

      const result = await deepResolvePromises(input);

      expect(result).toEqual({
        users: [
          {
            name: 'John',
            details: {
              age: 30,
              address: {
                city: 'New York',
                zip: '10001',
              },
            },
          },
        ],
        metadata: {
          createdAt: new Date('2024-01-01'),
          version: 1,
        },
      });
    });
  });
});
