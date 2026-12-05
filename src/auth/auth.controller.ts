import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { JwtRefreshGuard } from '../common/guards/jwt-refresh.guard.js';
import { ApiDoc } from '../common/swagger/api-docs.js';
import type { AuthUser } from '../common/types/auth-user.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';
import { RegisterCompanyDto } from './dto/register-company.dto.js';
import { RegisterUserDto } from './dto/register-user.dto.js';

const STRICT = { default: { limit: 5, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(STRICT)
  @Post('register')
  @ApiDoc('Register a user account', 'Creates a user, applies the configured welcome-hours gift, and returns the user profile and access/refresh tokens.', { status: 201, authenticated: false })
  register(@Body() dto: RegisterUserDto) {
    return this.auth.registerUser(dto);
  }

  @Public()
  @Throttle(STRICT)
  @Post('register-company')
  @ApiDoc('Register a company account', 'Creates a company account that remains pending until approved by an administrator.', { status: 201, authenticated: false })
  registerCompany(@Body() dto: RegisterCompanyDto) {
    return this.auth.registerCompany(dto);
  }

  @Public()
  @Throttle(STRICT)
  @HttpCode(200)
  @Post('login')
  @ApiDoc('Log in', 'Validates credentials and returns the public user profile with access and refresh tokens.', { authenticated: false, includeUnauthorized: true })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @HttpCode(200)
  @Post('refresh')
  @ApiDoc('Refresh tokens', 'Authenticates with refreshToken in the request body and rotates the access and refresh tokens.', { authTokenInBody: true })
  refresh(@Body() _dto: RefreshDto, @CurrentUser() user: AuthUser) {
    return this.auth.refresh(user.id, user.refreshToken!);
  }

  @HttpCode(200)
  @Post('logout')
  @ApiDoc('Log out', 'Revokes the current refresh-token session.')
  logout(@CurrentUser('id') userId: number) {
    return this.auth.logout(userId);
  }

  @Get('me')
  @ApiDoc('Get current user', 'Returns the public profile for the authenticated account.')
  me(@CurrentUser('id') userId: number) {
    return this.auth.me(userId);
  }
}