export const rbacConfig = {
  scopes: {
    global: {
      permissions: {
        platform: ['manage'],
      },
      roles: {
        admin: ['*'],
        user: [],
      },
    },
    organization: {
      permissions: {
        org: ['read', 'update', 'delete'],
        members: ['read', 'manage'],
        invitations: ['manage'],
      },
      roles: {
        owner: ['*'],
        admin: ['org.read', 'org.update', 'members.*', 'invitations.*'],
        member: ['org.read', 'members.read'],
      },
    },
  },
} as const;

export type RbacConfig = typeof rbacConfig;
