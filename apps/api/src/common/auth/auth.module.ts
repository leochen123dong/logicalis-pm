/**
 * AuthModule — provides ClerkGuard, AuthStrategy and the decorator set.
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthStrategy } from './auth.strategy.js';
import { ClerkGuard } from './auth.guard.js';

@Module({
  imports: [ConfigModule],
  providers: [AuthStrategy, ClerkGuard],
  exports: [AuthStrategy, ClerkGuard],
})
export class AuthModule {}