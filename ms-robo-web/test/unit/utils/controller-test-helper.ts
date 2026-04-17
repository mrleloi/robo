import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';

export interface MockBuses {
  commandBus: jest.Mocked<CommandBus>;
  queryBus: jest.Mocked<QueryBus>;
}

export interface ControllerTestContext<T> extends MockBuses {
  controller: T;
  module: TestingModule;
}

/**
 * Creates a NestJS testing module for controllers with mocked CommandBus and QueryBus.
 * Reduces boilerplate in controller spec files.
 *
 * @example
 * ```typescript
 * const { controller, commandBus, queryBus } = await createControllerTestModule(PortfolioController);
 *
 * commandBus.execute.mockResolvedValue({ id: 'result-id' });
 * const result = await controller.create(createDto, mockRequest);
 * expect(commandBus.execute).toHaveBeenCalledWith(expect.any(CreateCommand));
 * ```
 */
export async function createControllerTestModule<T>(
  controllerClass: new (...args: any[]) => T,
  additionalProviders: any[] = [],
): Promise<ControllerTestContext<T>> {
  const commandBus = {
    execute: jest.fn(),
  } as unknown as jest.Mocked<CommandBus>;

  const queryBus = {
    execute: jest.fn(),
  } as unknown as jest.Mocked<QueryBus>;

  const module = await Test.createTestingModule({
    controllers: [controllerClass],
    providers: [
      { provide: CommandBus, useValue: commandBus },
      { provide: QueryBus, useValue: queryBus },
      ...additionalProviders,
    ],
  }).compile();

  const controller = module.get<T>(controllerClass);

  return { controller, module, commandBus, queryBus };
}

/**
 * Creates mock buses that can be reused across tests.
 * Useful when you need to reset mocks in beforeEach.
 */
export function createMockBuses(): MockBuses {
  return {
    commandBus: {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>,
    queryBus: {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>,
  };
}
