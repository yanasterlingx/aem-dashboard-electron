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

/**
 * Result of a login attempt. `source` tells the UI whether the session
 * came from a live API call or from the offline PouchDB cache, so it can
 * show something like "Signed in offline" if relevant.
 */
export interface LoginResult {
  token: string;
  source: 'online' | 'offline';
}

/** Thrown when the API is unreachable and no matching offline credential exists either. */
export class OfflineLoginError extends Error {
  constructor(message = 'You appear to be offline and these credentials have not been used on this device before.') {
    super(message);
    this.name = 'OfflineLoginError';
  }
}
