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
        forms: ['read', 'create'],
      },
      roles: {
        owner: ['*'],
        admin: ['org.read', 'org.update', 'members.*', 'invitations.*', 'calendars.*', 'forms.*'],
        member: [
          'org.read',
          'members.read',
          'invitations.read',
          'calendars.read',
          'calendars.create',
          'forms.read',
          'forms.create',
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
