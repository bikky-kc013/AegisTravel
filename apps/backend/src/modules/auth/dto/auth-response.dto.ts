export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthResponseDto {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  user: Record<string, unknown>;
}
