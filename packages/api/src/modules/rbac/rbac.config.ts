export const rbacConfig = {
  scopes: {
    global: {
      permissions: {
        admin: ['provision', 'revoke'],
        users: ['read', 'manage', 'impersonate'],
        organizations: ['read'],
        audit: ['read', 'export'],
        calendars: ['read'],
        forms: ['read'],
        redirects: ['read', 'manage'],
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
        invitations: ['read', 'manage', 'share'],
        calendars: ['read', 'create'],
        forms: ['read', 'create'],
        tags: ['read', 'manage'],
        plugins: ['read', 'manage'],
        bulk: ['import', 'export'],
        apiKeys: ['read', 'manage'],
      },
      roles: {
        owner: ['*'],
        admin: [
          'org.read',
          'org.update',
          'members.*',
          'invitations.*',
          'calendars.*',
          'forms.*',
          'tags.*',
          'plugins.*',
          'bulk.export',
          'apiKeys.*',
        ],
        member: [
          'org.read',
          'members.read',
          'invitations.read',
          'calendars.read',
          'calendars.create',
          'forms.read',
          'forms.create',
          'tags.read',
          'plugins.read',
        ],
      },
    },
    calendar: {
      permissions: {
        calendar: ['read', 'update', 'delete'],
        members: ['read', 'add', 'update', 'remove'],
        availability: ['read', 'manage'],
        plugins: ['read', 'manage'],
        presets: ['read', 'manage'],
      },
      roles: {
        owner: ['*'],
        editor: [
          'calendar.read',
          'calendar.update',
          'members.*',
          'availability.*',
          'plugins.*',
          'presets.*',
        ],
        viewer: [
          'calendar.read',
          'members.read',
          'availability.read',
          'plugins.read',
          'presets.read',
        ],
      },
    },
    form: {
      permissions: {
        form: ['read', 'update', 'delete'],
        members: ['read', 'add', 'update', 'remove'],
      },
      roles: {
        owner: ['*'],
        editor: ['form.read', 'form.update', 'members.*'],
        viewer: ['form.read', 'members.read'],
      },
    },
  },
} as const;

export type RbacConfig = typeof rbacConfig;
