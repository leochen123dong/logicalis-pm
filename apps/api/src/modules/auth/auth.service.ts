import { Injectable } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { AuthUser } from '../../common/auth/auth.decorators.js';

@Injectable()
export class AuthService {
  async me(user: AuthUser) {
    // TODO: lookup internal user + roles + tenant settings
    const u = await prisma.user.findFirst({
      where: { tenantId: user.tenantId, clerkUserId: user.userId },
      include: { userRoles: { include: { role: true } } },
    });
    return u ?? { tenantId: user.tenantId, clerkUserId: user.userId };
  }
}