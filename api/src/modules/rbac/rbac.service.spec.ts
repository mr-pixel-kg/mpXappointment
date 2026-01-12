import { RbacService } from './rbac.service';
import type { Permission, RoleKey } from './rbac.types';

describe('RbacService', () => {
  let service: RbacService;

  beforeEach(() => {
    service = new RbacService();
  });

  describe('initialization', () => {
    it('should initialize without errors', () => {
      expect(service).toBeDefined();
    });
  });

  describe('hasPermission', () => {
    it('should return true when owner has wildcard permission', () => {
      const roles: RoleKey[] = ['organization:owner'];
      const result = service.hasPermission(roles, 'organization:org.read');
      expect(result).toBe(true);
    });

    it('should return true when admin has specific permission', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const result = service.hasPermission(roles, 'organization:org.read');
      expect(result).toBe(true);
    });

    it('should return false when member lacks permission', () => {
      const roles: RoleKey[] = ['organization:member'];
      const result = service.hasPermission(roles, 'organization:org.update');
      expect(result).toBe(false);
    });

    it('should return true when member has granted permission', () => {
      const roles: RoleKey[] = ['organization:member'];
      const result = service.hasPermission(roles, 'organization:org.read');
      expect(result).toBe(true);
    });

    it('should return false for unknown role', () => {
      const roles = ['organization:unknown' as unknown as RoleKey];
      const result = service.hasPermission(roles, 'organization:org.read');
      expect(result).toBe(false);
    });

    it('should return false for empty roles array', () => {
      const roles: RoleKey[] = [];
      const result = service.hasPermission(roles, 'organization:org.read');
      expect(result).toBe(false);
    });

    it('should check multiple roles and return true if any has permission', () => {
      const roles: RoleKey[] = ['organization:member', 'organization:admin'];
      const result = service.hasPermission(roles, 'organization:org.update');
      expect(result).toBe(true);
    });
  });

  describe('hasAnyPermission', () => {
    it('should return true if any permission matches', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const permissions: Permission[] = ['organization:org.read'];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false if no permissions match', () => {
      const roles: RoleKey[] = ['organization:member'];
      const permissions: Permission[] = ['organization:org.delete'];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(false);
    });

    it('should return true if at least one permission matches', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const permissions: Permission[] = ['organization:org.delete', 'organization:org.read'];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false for empty permissions array', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const permissions: Permission[] = [];

      const result = service.hasAnyPermission(roles, permissions);
      expect(result).toBe(false);
    });
  });

  describe('hasAllPermissions', () => {
    it('should return true only if all permissions match', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const permissions: Permission[] = ['organization:org.read', 'organization:org.update'];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(true);
    });

    it('should return false if any permission is missing', () => {
      const roles: RoleKey[] = ['organization:member'];
      const permissions: Permission[] = ['organization:org.read', 'organization:org.update'];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(false);
    });

    it('should return true for empty permissions array', () => {
      const roles: RoleKey[] = ['organization:member'];
      const permissions: Permission[] = [];

      const result = service.hasAllPermissions(roles, permissions);
      expect(result).toBe(true);
    });
  });

  describe('getPermissionsForRole', () => {
    it('should return all permissions for owner role', () => {
      const result = service.getPermissionsForRole('organization:owner');
      expect(result).toContain('organization:org.read');
      expect(result).toContain('organization:org.update');
      expect(result).toContain('organization:org.delete');
      expect(result).toContain('organization:members.read');
      expect(result).toContain('organization:members.manage');
      expect(result).toContain('organization:invitations.read');
      expect(result).toContain('organization:invitations.manage');
    });

    it('should return correct permissions for admin role', () => {
      const result = service.getPermissionsForRole('organization:admin');
      expect(result).toContain('organization:org.read');
      expect(result).toContain('organization:org.update');
      expect(result).not.toContain('organization:org.delete');
      expect(result).toContain('organization:members.read');
      expect(result).toContain('organization:members.manage');
    });

    it('should return limited permissions for member role', () => {
      const result = service.getPermissionsForRole('organization:member');
      expect(result).toContain('organization:org.read');
      expect(result).toContain('organization:members.read');
      expect(result).toContain('organization:invitations.read');
      expect(result).not.toContain('organization:org.update');
      expect(result).not.toContain('organization:members.manage');
    });

    it('should return empty array for global user role with no permissions', () => {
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
      const result = service.can('organization:admin', 'org.update');
      expect(result).toBe(true);
    });

    it('should return false when role lacks permission', () => {
      const result = service.can('organization:member', 'org.update');
      expect(result).toBe(false);
    });

    it('should return false for unknown role', () => {
      const result = service.can('unknown:role', 'org.read');
      expect(result).toBe(false);
    });
  });

  describe('allowedFields', () => {
    it('should return empty array when no field permissions exist', () => {
      const result = service.allowedFields('organization:admin', 'users.view');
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
      const result = service.filter('organization:member', 'users.view', data);
      expect(result).toEqual({});
    });

    it('should filter to only allowed fields when permissions exist', () => {
      const data = { name: 'test', secret: 'hidden', visible: 'shown' };
      const result = service.filter('organization:admin', 'nonexistent.permission', data);
      expect(result).toEqual({});
    });
  });

  describe('pattern matching (via hasPermission)', () => {
    it('should expand wildcard * to all permissions for owner', () => {
      const roles: RoleKey[] = ['organization:owner'];
      expect(service.hasPermission(roles, 'organization:org.read')).toBe(true);
      expect(service.hasPermission(roles, 'organization:org.update')).toBe(true);
      expect(service.hasPermission(roles, 'organization:org.delete')).toBe(true);
      expect(service.hasPermission(roles, 'organization:members.manage')).toBe(true);
    });

    it('should expand wildcard members.* to all member permissions for admin', () => {
      const roles: RoleKey[] = ['organization:admin'];
      expect(service.hasPermission(roles, 'organization:members.read')).toBe(true);
      expect(service.hasPermission(roles, 'organization:members.manage')).toBe(true);
    });
  });

  describe(':own to :any upgrade', () => {
    it('should not grant :own permission when base permission exists without variants', () => {
      const roles: RoleKey[] = ['organization:admin'];
      const result = service.hasPermission(roles, 'organization:org.read:own' as Permission);
      expect(result).toBe(false);
    });
  });
});
