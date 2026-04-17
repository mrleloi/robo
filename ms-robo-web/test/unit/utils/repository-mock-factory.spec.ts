import { RepositoryMockFactory } from './repository-mock-factory';

describe('RepositoryMockFactory', () => {
  it('should create a mock repository', () => {
    const mockRepo = RepositoryMockFactory.createMockRepository();
    expect(mockRepo).toBeDefined();
    expect(typeof mockRepo.findOne).toBe('function');
    expect(typeof mockRepo.save).toBe('function');
  });
});
