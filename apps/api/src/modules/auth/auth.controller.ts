/**
 * Auth domain module — `/api/auth/*` endpoints.
 *
 *  GET /api/auth/me     — current user (resolved from Clerk userId)
 *  POST /api/auth/login — magic-link / SSO entry (delegated to Clerk)
 */

import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthService } from './auth.service.js';

const loginSchema = z.object({
  redirectUrl: z.string().url().optional(),
});

@Controller('auth')
@UseGuards(ClerkGuard, RbacGuard)
export class AuthController {
  constructor(private readonly svc: AuthService) {}

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    return this.svc.me(user);
  }

  @Post('login')
  async login(@Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>) {
    // Clerk handles actual sign-in via SDK on the frontend;
    // this endpoint exists for completeness / future SSO callbacks.
    return { redirectUrl: body.redirectUrl ?? '/' };
  }
}