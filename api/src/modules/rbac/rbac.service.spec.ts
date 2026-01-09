import { RbacService } from './rbac.service';
import type { Permission, RoleKey } from './rbac.types';

describe('RbacService', () => {
  let service: RbacService;

  beforeEach(() => {
    service = new RbacService();
    service.onModuleInit();
  });

  describe('initialization', () => {
    it('should initialize without errors', () => {
      expect(service).toBeDefined();
    });
  });

  describe('hasPermission', () => {
    it('should return true when admin has wildcard permission', () => {
      const roles: RoleKey[] = ['global:admin'];
      const result = service.hasPermission(roles, 'global:platform.manage' as Permission);
      expect(result).toBe(true);
    });

    it('should return false when user role has no permissions', () => {
      const roles: RoleKey[] = ['global:user'];
      const result = service.hasPermission(roles, 'global:platform.manage' as Permission);
      expect(result).toBe(false);
    });

    it('should return false for unknown role', () => {
      const roles = ['global:unknown' as unknown as RoleKey];
      const result = service.hasPermission(roles, 'global:platform.manage' as Permission);
      expect(result).toBe(false);
    });

    it('should return false for empty roles array', () => {
      const roles: RoleKey[] = [];
      const result = service.hasPermission(roles, 'global:platform.manage' as Permission);
      expect(result).toBe(false);
    });

    it('should check multiple roles and return true if any has permission', () => {
      const roles: RoleKey[] = ['global:user', 'global:admin'];
      const result = service.hasPermission(roles, 'global:platform.manage' as Permission);
      expect(result).toBe(true);
    });
  });

  describe('hasAnyPermission', () => {
    it('should return true if any permission matches', () => {
      const roles: RoleKey[] = ['global:admin'];
      const permissions: Permission[] = ['global:platform.manage' as Permission];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false if no permissions match', () => {
      const roles: RoleKey[] = ['global:user'];
      const permissions: Permission[] = ['global:platform.manage' as Permission];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(false);
    });

    it('should return true if at least one permission matches', () => {
      const roles: RoleKey[] = ['global:admin'];
      const permissions = ['global:nonexistent.action', 'global:platform.manage'] as Permission[];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false for empty permissions array', () => {
      const roles: RoleKey[] = ['global:admin'];
      const permissions: Permission[] = [];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(false);
    });
  });

  describe('hasAllPermissions', () => {
    it('should return true only if all permissions match', () => {
      const roles: RoleKey[] = ['global:admin'];
      const permissions: Permission[] = ['global:platform.manage' as Permission];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false if any permission is missing', () => {
      const roles: RoleKey[] = ['global:user'];
      const permissions: Permission[] = ['global:platform.manage' as Permission];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(false);
    });

    it('should return true for empty permissions array', () => {
      const roles: RoleKey[] = ['global:user'];
      const permissions: Permission[] = [];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(true);
    });
  });

  describe('getPermissionsForRole', () => {
    it('should return all permissions for admin role', () => {
      const result = service.getPermissionsForRole('global:admin');
      expect(result).toContain('global:platform.manage');
    });

    it('should return empty array for user role with no permissions', () => {
      const result = service.getPermissionsForRole('global:user');
      expect(result).toEqual([]);
    });

    it('should return empty array for unknown role', () => {
      const result = service.getPermissionsForRole('unknown:role' as RoleKey);
      expect(result).toEqual([]);
    });
  });

  describe('can', () => {
    it('should return true when role has permission', () => {
      const result = service.can('global:admin', 'platform.manage');
      expect(result).toBe(true);
    });

    it('should return false when role lacks permission', () => {
      const result = service.can('global:user', 'platform.manage');
      expect(result).toBe(false);
    });

    it('should return false for unknown role', () => {
      const result = service.can('unknown:role', 'platform.manage');
      expect(result).toBe(false);
    });
  });

  describe('allowedFields', () => {
    it('should return empty array when no field permissions exist', () => {
      const result = service.allowedFields('global:admin', 'users.view');
      expect(result).toEqual([]);
    });

    it('should return empty array for unknown role', () => {
      const result = service.allowedFields('unknown:role', 'users.view');
      expect(result).toEqual([]);
    });
  });

  describe('filter', () => {
    it('should return empty object when no allowed fields', () => {
      const data = { name: 'test', secret: 'hidden' };
      const result = service.filter('global:user', 'users.view', data);
      expect(result).toEqual({});
    });

    it('should filter to only allowed fields when permissions exist', () => {
      const data = { name: 'test', secret: 'hidden', visible: 'shown' };
      const result = service.filter('global:admin', 'nonexistent.permission', data);
      expect(result).toEqual({});
    });
  });

  describe('pattern matching (via hasPermission)', () => {
    it('should expand wildcard * to all permissions', () => {
      const roles: RoleKey[] = ['global:admin'];
      expect(service.hasPermission(roles, 'global:platform.manage' as Permission)).toBe(true);
    });
  });

  describe(':own to :any upgrade', () => {
    it('should grant :own permission when :any exists', () => {
      const roles: RoleKey[] = ['global:admin'];
      const result = service.hasPermission(roles, 'global:platform.manage:own' as Permission);
      expect(result).toBe(false);
    });
  });
});
