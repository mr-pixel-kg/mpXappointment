import { Role } from '@/module/users/entities/user.entity';

export interface JwtPayload {
  userId: string;
  type: string;
}

export interface RequestUser {
  id: string;
  email: string;
  role: Role;
  firstName?: string;
  lastName?: string;
}

export type NestedResources = {
  organization?: any;
  calendar?: any;
  timeSegment?: any;
};

export interface AuthenticatedRequest extends Request {
  user: RequestUser;
  resources: NestedResources;
  params: Record<string, any>;
}
