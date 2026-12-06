import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const usersService = {
    create: jest.fn(),
    findById: jest.fn(),
    findByEmailWithPassword: jest.fn(),
  };
  const jwtService = { signAsync: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  describe('signup', () => {
    it('hashes the password and never returns it', async () => {
      usersService.create.mockImplementation(async (data) => ({
        id: 'u1',
        ...data,
      }));

      const result = await service.signup({
        name: 'Jane',
        email: 'Jane@Example.com',
        password: 'password123',
      });

      const stored = usersService.create.mock.calls[0][0];
      expect(stored.email).toBe('jane@example.com');
      expect(stored.password).not.toBe('password123');
      expect(await bcrypt.compare('password123', stored.password)).toBe(true);
      expect(result).not.toHaveProperty('password');
      expect(result.id).toBe('u1');
    });
  });

  describe('login', () => {
    it('returns an access token for valid credentials', async () => {
      const hash = await bcrypt.hash('password123', 4);
      usersService.findByEmailWithPassword.mockResolvedValue({
        id: 'u1',
        email: 'jane@example.com',
        password: hash,
      });
      jwtService.signAsync.mockResolvedValue('signed.jwt.token');

      const result = await service.login({ email: 'jane@example.com', password: 'password123' });

      expect(result).toEqual({ accessToken: 'signed.jwt.token' });
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 'u1', email: 'jane@example.com' });
    });

    it('throws a generic 401 for a wrong password', async () => {
      const hash = await bcrypt.hash('password123', 4);
      usersService.findByEmailWithPassword.mockResolvedValue({
        id: 'u1',
        email: 'jane@example.com',
        password: hash,
      });

      await expect(
        service.login({ email: 'jane@example.com', password: 'wrong' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });

    it('throws the same generic 401 for an unknown email', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'password123' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });
  });

  describe('getProfile', () => {
    it('returns the user without password', async () => {
      usersService.findById.mockResolvedValue({
        id: 'u1',
        name: 'Jane',
        email: 'jane@example.com',
        password: 'hash',
      });
      const result = await service.getProfile('u1');
      expect(result).not.toHaveProperty('password');
      expect(result.email).toBe('jane@example.com');
    });

    it('throws 401 when the user no longer exists', async () => {
      usersService.findById.mockResolvedValue(null);
      await expect(service.getProfile('missing')).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
