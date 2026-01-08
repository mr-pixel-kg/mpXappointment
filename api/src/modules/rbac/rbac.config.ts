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
  },
} as const;

export type RbacConfig = typeof rbacConfig;
