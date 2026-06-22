export interface LoginRequest {
  username: string;
  password: string;
}

/**
 * The login API responds with a Bearer token. Some backends wrap it as
 * `{ token: "..." }` or `{ access_token: "..." }`, others return the raw
 * token string in the response body. We normalize both shapes in the
 * AuthService so the rest of the app only ever deals with a plain string.
 */
export interface LoginResponse {
  token?: string;
  access_token?: string;
  bearerToken?: string;
  [key: string]: unknown;
}
