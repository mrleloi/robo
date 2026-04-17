import { AuthSessionService } from '@core/application/identity/services/auth-session.service';
import { User } from '@core/domain/identity/entities/user.entity';
import { InvalidCredentialsError } from '@core/domain/identity/errors/identity.errors';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';

describe('AuthSessionService', () => {
  let service: AuthSessionService;
  let userRepository: any;
  let sessionRepository: any;
  let tokenService: any;
  let roleRepository: any;

  const mockUser = User.reconstitute({
    id: 'user-123',
    username: 'testuser',
    roleId: 'role-client',
    companyId: 'company-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const mockUserWithRelations = {
    user: mockUser,
    agent: null,
    client: { id: 'client-123', name: 'Test User', status: 'active' },
    account: null,
  };

  const mockRoleWithPermissions = {
    id: 'role-client',
    name: 'user',
    permissions: [
      { permissionCode: 'portfolio:read', scope: 'own' },
      { permissionCode: 'account:read', scope: 'own' },
    ],
  };

  const mockSession = {
    id: 'session-123',
    user: mockUser,
    hash: 'sessionHash123',
  };

  const allowedRoles = [RoleEnum.TradingRepresentative, RoleEnum.User];

  beforeEach(() => {
    userRepository = {
      findByIdWithRelations: jest.fn(),
    };

    sessionRepository = {
      create: jest.fn(),
    };

    tokenService = {
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
    };

    roleRepository = {
      findByIdWithPermissions: jest.fn(),
    };

    service = new AuthSessionService(
      userRepository,
      sessionRepository,
      tokenService,
      roleRepository,
    );
  });

  it('should create a full auth session with tokens', async () => {
    roleRepository.findByIdWithPermissions.mockResolvedValue(
      mockRoleWithPermissions,
    );
    sessionRepository.create.mockResolvedValue(mockSession);
    tokenService.signAccessToken.mockResolvedValue({
      token: 'accessToken123',
      tokenExpires: 3600,
    });
    tokenService.signRefreshToken.mockResolvedValue({
      refreshToken: 'refreshToken123',
    });
    userRepository.findByIdWithRelations.mockResolvedValue(
      mockUserWithRelations,
    );

    const result = await service.createAuthSession({
      user: mockUser,
      allowedRoles,
    });

    expect(result.token).toBe('accessToken123');
    expect(result.tokenExpires).toBe(3600);
    expect(result.refreshToken).toBe('refreshToken123');
    expect(result.userWithRelations).toBe(mockUserWithRelations);
    expect(result.roleName).toBe('user');

    expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
      'role-client',
    );
    expect(sessionRepository.create).toHaveBeenCalledWith({
      user: mockUser,
      hash: expect.any(String),
    });
    expect(tokenService.signAccessToken).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-123',
        role: 'user',
        roleId: 'role-client',
        sessionId: 'session-123',
        permissions: [
          { code: 'portfolio:read', scope: 'own' },
          { code: 'account:read', scope: 'own' },
        ],
      }),
    );
  });

  it('should throw when user has no roleId', async () => {
    const userWithoutRole = { ...mockUser, roleId: null } as any;

    await expect(
      service.createAuthSession({
        user: userWithoutRole,
        allowedRoles,
      }),
    ).rejects.toThrow(InvalidCredentialsError);

    expect(roleRepository.findByIdWithPermissions).not.toHaveBeenCalled();
  });

  it('should throw when role not found', async () => {
    roleRepository.findByIdWithPermissions.mockResolvedValue(null);

    await expect(
      service.createAuthSession({ user: mockUser, allowedRoles }),
    ).rejects.toThrow(InvalidCredentialsError);

    expect(sessionRepository.create).not.toHaveBeenCalled();
  });

  it('should throw when role is not in allowed roles', async () => {
    const adminRole = { ...mockRoleWithPermissions, name: 'staff' };
    roleRepository.findByIdWithPermissions.mockResolvedValue(adminRole);

    await expect(
      service.createAuthSession({ user: mockUser, allowedRoles }),
    ).rejects.toThrow(InvalidCredentialsError);

    expect(sessionRepository.create).not.toHaveBeenCalled();
  });

  it('should handle role with no permissions', async () => {
    const roleNoPerms = { ...mockRoleWithPermissions, permissions: null };
    roleRepository.findByIdWithPermissions.mockResolvedValue(roleNoPerms);
    sessionRepository.create.mockResolvedValue(mockSession);
    tokenService.signAccessToken.mockResolvedValue({
      token: 'token',
      tokenExpires: 3600,
    });
    tokenService.signRefreshToken.mockResolvedValue({
      refreshToken: 'refresh',
    });
    userRepository.findByIdWithRelations.mockResolvedValue(
      mockUserWithRelations,
    );

    const result = await service.createAuthSession({
      user: mockUser,
      allowedRoles,
    });

    expect(tokenService.signAccessToken).toHaveBeenCalledWith(
      expect.objectContaining({ permissions: [] }),
    );
    expect(result.token).toBe('token');
  });
});
