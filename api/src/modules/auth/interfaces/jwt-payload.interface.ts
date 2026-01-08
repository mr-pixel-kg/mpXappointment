export interface JwtPayload {
  sub: string;
  sessionId: string;
  iat?: number;
  exp?: number;
}

export interface JwtRefreshPayload {
  sessionId: string;
  hash: string;
  iat?: number;
  exp?: number;
}
