import type { Role } from './roles.enum.js';

export interface JwtPayload {
  /** user id serialized as string (BigInt cannot be JSON directly) */
  sub: string;
  email: string;
  role: Role;
  /** null = user has access to all locations (admins) */
  locationId: string | null;
  iat: number;
  exp: number;
}
