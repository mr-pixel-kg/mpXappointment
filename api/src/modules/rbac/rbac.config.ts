export const rbacConfig = {
  scopes: {
    global: {
      permissions: {},
      roles: {
        admin: ['*'],
        user: [],
      },
    },
    organization: {
      permissions: {
        org: ['read', 'update', 'delete'],
        members: ['read', 'manage'],
        invitations: ['read', 'manage'],
      },
      roles: {
        owner: ['*'],
        admin: ['org.read', 'org.update', 'members.*', 'invitations.*'],
        member: ['org.read', 'members.read', 'invitations.read'],
      },
    },
  },
} as const;

export type RbacConfig = typeof rbacConfig;
