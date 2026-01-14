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
        calendars: ['read', 'create'],
      },
      roles: {
        owner: ['*'],
        admin: ['org.read', 'org.update', 'members.*', 'invitations.*', 'calendars.*'],
        member: [
          'org.read',
          'members.read',
          'invitations.read',
          'calendars.read',
          'calendars.create',
        ],
      },
    },
    calendar: {
      permissions: {
        calendar: ['read', 'update', 'delete'],
        members: ['read', 'add', 'update', 'remove'],
        availability: ['read', 'manage'],
      },
      roles: {
        owner: ['*'],
        editor: ['calendar.read', 'calendar.update', 'members.*', 'availability.*'],
        viewer: ['calendar.read', 'members.read', 'availability.read'],
      },
    },
  },
} as const;

export type RbacConfig = typeof rbacConfig;
