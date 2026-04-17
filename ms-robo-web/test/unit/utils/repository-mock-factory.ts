/**
 * Generic TypeORM repository mock factory
 */
export class RepositoryMockFactory {
  static createMockRepository<_T = any>() {
    return {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      create: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
        getOne: jest.fn(),
      })),
    };
  }
}

/**
 * Domain-specific mock factories for application layer ports
 */
export class MockFactories {
  // Identity & Authentication
  static createUserRepository() {
    return {
      findById: jest.fn(),
      findByUsername: jest.fn(),
      findByIdWithRelations: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  }

  static createSessionRepository() {
    return {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteByUserId: jest.fn(),
    };
  }

  static createTokenService() {
    return {
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
    };
  }

  static createPasswordHasher() {
    return {
      hash: jest.fn(),
      compare: jest.fn(),
    };
  }

  // Account & Portfolio
  static createAccountRepository() {
    return {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      isOwnedByUser: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
  }

  static createPortfolioRepository() {
    return {
      findById: jest.fn(),
      findByAccountId: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  }

  // Request workflows (Withdraw, Funding, Portfolio)
  static createRequestRepository() {
    return {
      findById: jest.fn(),
      findByAccountId: jest.fn(),
      findByRequesterId: jest.fn(),
      hasPendingRequest: jest.fn(),
      findPendingApprovals: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
  }

  // Trading
  static createInstrumentRepository() {
    return {
      findById: jest.fn(),
      findByShortName: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  }

  static createMovementRepository() {
    return {
      findById: jest.fn(),
      findByAccountId: jest.fn(),
      findOpenOrders: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
  }

  static createBalanceRepository() {
    return {
      findByAccountId: jest.fn(),
      findByAccountIdAndCurrency: jest.fn(),
      update: jest.fn(),
    };
  }

  static createHoldingRepository() {
    return {
      findByAccountId: jest.fn(),
      findByAccountIdAndInstrumentId: jest.fn(),
      update: jest.fn(),
    };
  }

  static createPriceRepository() {
    return {
      findByInstrumentId: jest.fn(),
      findLatestByInstrumentId: jest.fn(),
    };
  }

  // Notifications
  static createNotificationPort() {
    return {
      notifyRequestCreated: jest.fn(),
      notifyRequestApproved: jest.fn(),
      notifyRequestRejected: jest.fn(),
      notifyRequestCancelled: jest.fn(),
      notifyRequestCompleted: jest.fn(),
    };
  }

  // Authorization
  static createRoleRepository() {
    return {
      findById: jest.fn(),
      findByName: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  }

  static createPermissionRepository() {
    return {
      findById: jest.fn(),
      findByCode: jest.fn(),
      findByRoleId: jest.fn(),
      addToRole: jest.fn(),
      removeFromRole: jest.fn(),
    };
  }

  // File storage
  static createFileAttachmentRepository() {
    return {
      save: jest.fn(),
      findByKey: jest.fn(),
      deleteByKey: jest.fn(),
    };
  }

  static createStorageAdapter() {
    return {
      upload: jest.fn(),
      download: jest.fn(),
      delete: jest.fn(),
      getSignedUrl: jest.fn(),
    };
  }
}
