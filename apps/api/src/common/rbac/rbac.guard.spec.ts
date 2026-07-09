/**
 * RbacGuard unit tests.
 *
 * The guard:
 *   1. Reads @RequirePermission metadata via Reflector.
 *   2. Throws if there's no auth on the request (ClerkGuard must run first).
 *   3. Loads role bindings via RbacUserService.
 *   4. Calls `can()` from @logicalis/rbac with a built AccessContext.
 *   5. Returns true on allow, throws ForbiddenException on deny.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { can, ForbiddenError } from '@logicalis/rbac';
import { RbacGuard } from './rbac.guard.js';
import { RbacUserService } from './rbac-user.service.js';
import { PERMISSION_KEY } from './rbac.decorators.js';

jest.mock('@logicalis/rbac', () => ({
  can: jest.fn(),
  ForbiddenError: class ForbiddenError extends Error {
    constructor(message = 'Forbidden') {
      super(message);
      this.name = 'ForbiddenError';
    }
  },
}));

describe('RbacGuard', () => {
  let guard: RbacGuard;
  let reflector: Reflector;
  let users: jest.Mocked<RbacUserService>;

  /**
   * Helper: build a fake ExecutionContext carrying an HTTP request.
   */
  function makeContext(opts: {
    perm?: [string, string];
    auth?: { tenantId: string; userId: string } | null;
    params?: Record<string, string>;
    handler?: Function;
    klass?: Function;
  }): ExecutionContext {
    const handler = opts.handler ?? (() => undefined);
    const klass = opts.klass ?? class {};
    const req: { auth?: unknown; params?: Record<string, string> } = {};
    if (opts.auth !== null) req.auth = opts.auth;
    if (opts.params) req.params = opts.params;
    return {
      getHandler: () => handler,
      getClass: () => klass,
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RbacGuard,
        Reflector,
        {
          provide: RbacUserService,
          useValue: { resolveRoles: jest.fn() },
        },
      ],
    }).compile();
    guard = module.get<RbacGuard>(RbacGuard);
    reflector = module.get<Reflector>(Reflector);
    users = module.get(RbacUserService);
    jest.clearAllMocks();
  });

  describe('metadata', () => {
    it('returns true (no-op) when there is no @RequirePermission metadata', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
      const ctx = makeContext({ auth: { tenantId: 't1', userId: 'u1' } });
      const result = await guard.canActivate(ctx);
      expect(result).toBe(true);
      expect(can).not.toHaveBeenCalled();
      expect(users.resolveRoles).not.toHaveBeenCalled();
    });
  });

  describe('missing auth', () => {
    it('throws ForbiddenException when no auth is on the request', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      const ctx = makeContext({ auth: null });
      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
      await expect(guard.canActivate(ctx)).rejects.toThrow(/No auth context/);
    });
  });

  describe('domain resolution', () => {
    it('uses project:<id> when req.params.projectId is present', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'pm', projectId: 'p1' }]);
      (can as jest.Mock).mockResolvedValue(true);
      await guard.canActivate(
        makeContext({
          auth: { tenantId: 't1', userId: 'u1' },
          params: { projectId: 'proj-abc' },
        }),
      );
      const accessArg = (can as jest.Mock).mock.calls[0][0];
      expect(accessArg.domain).toBe('project:proj-abc');
    });

    it('falls back to tenantId when no projectId is in params', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['customer', 'read']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'sales', projectId: null }]);
      (can as jest.Mock).mockResolvedValue(true);
      await guard.canActivate(
        makeContext({ auth: { tenantId: 'tenant-xyz', userId: 'u1' } }),
      );
      const accessArg = (can as jest.Mock).mock.calls[0][0];
      expect(accessArg.domain).toBe('tenant-xyz');
    });
  });

  describe('access context', () => {
    it('builds an AccessContext with userId, tenantId, roles, resource, action, domain', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['opportunity', 'update']);
      const roles = [
        { role: 'sales' as const, projectId: null },
        { role: 'pm' as const, projectId: 'p1' },
      ];
      (users.resolveRoles as jest.Mock).mockResolvedValue(roles);
      (can as jest.Mock).mockResolvedValue(true);
      await guard.canActivate(
        makeContext({
          auth: { tenantId: 't1', userId: 'u-7' },
          params: { projectId: 'p1' },
        }),
      );
      const accessArg = (can as jest.Mock).mock.calls[0][0];
      expect(accessArg).toEqual({
        userId: 'u-7',
        tenantId: 't1',
        roles,
        resource: 'opportunity',
        action: 'update',
        domain: 'project:p1',
      });
    });

    it('mutates req.auth.roles with the resolved role bindings', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      const roles = [{ role: 'pm', projectId: 'p1' }];
      (users.resolveRoles as jest.Mock).mockResolvedValue(roles);
      (can as jest.Mock).mockResolvedValue(true);

      const auth: { tenantId: string; userId: string; roles?: unknown } = {
        tenantId: 't1',
        userId: 'u1',
      };
      const req: { auth: typeof auth; params?: Record<string, string> } = { auth };
      const ctx = {
        getHandler: () => () => undefined,
        getClass: () => class {},
        switchToHttp: () => ({ getRequest: () => req }),
      } as unknown as ExecutionContext;

      await guard.canActivate(ctx);
      expect(auth.roles).toEqual(roles);
    });

    it('passes the resource/action straight from the @RequirePermission metadata', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ticket', 'resolve']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'after_sales', projectId: null }]);
      (can as jest.Mock).mockResolvedValue(true);
      await guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } }));
      const accessArg = (can as jest.Mock).mock.calls[0][0];
      expect(accessArg.resource).toBe('ticket');
      expect(accessArg.action).toBe('resolve');
    });
  });

  describe('decision propagation', () => {
    it('returns true when can() allows', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'pm', projectId: null }]);
      (can as jest.Mock).mockResolvedValue(true);
      const result = await guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } }));
      expect(result).toBe(true);
    });

    it('throws ForbiddenException with a descriptive message when can() denies', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'delete']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'customer', projectId: null }]);
      (can as jest.Mock).mockResolvedValue(false);
      await expect(
        guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } })),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } })),
      ).rejects.toThrow(/Not allowed to delete project/);
    });

    it('translates ForbiddenError from the rbac package into ForbiddenException', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'update']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'pm', projectId: null }]);
      (can as jest.Mock).mockRejectedValue(new ForbiddenError('ABAC denied: customer mismatch'));
      await expect(
        guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } })),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } })),
      ).rejects.toThrow(/ABAC denied/);
    });

    it('rethrows non-ForbiddenError exceptions unchanged', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([{ role: 'pm', projectId: null }]);
      const boom = new Error('database is on fire');
      (can as jest.Mock).mockRejectedValue(boom);
      await expect(
        guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } })),
      ).rejects.toThrow('database is on fire');
    });
  });

  describe('reflector wiring', () => {
    it('reads the PERMISSION_KEY from both the handler and the class', async () => {
      // Spy is set up AFTER clearAllMocks so it stays alive.
      const spy = jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['project', 'read']);
      (users.resolveRoles as jest.Mock).mockResolvedValue([]);
      (can as jest.Mock).mockResolvedValue(true);
      await guard.canActivate(makeContext({ auth: { tenantId: 't1', userId: 'u1' } }));
      expect(spy).toHaveBeenCalledWith(PERMISSION_KEY, [expect.any(Function), expect.any(Function)]);
      spy.mockRestore();
    });
  });
});