import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const user = {
    id: 'u1',
    email: 'a@b.com',
    passwordHash: null as string | null,
    provider: 'local',
  };

  const usersService = {
    findByEmail: jest.fn(),
    createWithDefaults: jest.fn(),
    setRefreshTokenHash: jest.fn(),
    findById: jest.fn(),
  } as any;

  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('signed-token'),
  } as any;

  const config = { get: jest.fn().mockReturnValue('secret') } as any;

  let svc: AuthService;
  beforeEach(() => {
    jest.clearAllMocks();
    svc = new AuthService(usersService, jwtService, config);
  });

  it('registers a new user and returns tokens', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.createWithDefaults.mockImplementation(async (d: any) => ({
      ...user,
      ...d,
    }));
    const result = await svc.register({
      email: 'a@b.com',
      password: 'password123',
    });
    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).toBe('signed-token');
    expect(usersService.setRefreshTokenHash).toHaveBeenCalled();
  });

  it('rejects login with a wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...user,
      passwordHash: '$2b$10$invalidhashvalue................',
    });
    await expect(
      svc.login({ email: 'a@b.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
