import { Injectable } from '@angular/core';
import PouchDB from 'pouchdb-browser';
import { sha256Hex } from '../utils/crypto.util';

/** Shape of the document content we store (excluding PouchDB's _id/_rev metadata). */
interface CredentialDocContent {
  username: string;
  passwordHash: string;
  token: string;
  cachedAt: string;
}

type CredentialDoc = CredentialDocContent & PouchDB.Core.IdMeta & PouchDB.Core.GetMeta;

const DB_NAME = 'aem_auth_cache';
const DOC_PREFIX = 'cred:';

/**
 * Caches the last successful login per username in a local PouchDB
 * (IndexedDB-backed) database, so the desktop app can validate a user's
 * credentials offline when the login API is unreachable.
 *
 * Only a SHA-256 hash of the password is ever stored — never the
 * plaintext password.
 */
@Injectable({ providedIn: 'root' })
export class PouchAuthService {
  private readonly db = new PouchDB<CredentialDocContent>(DB_NAME);

  /**
   * Called after a successful online login. Stores/updates the cached
   * credential so the same user can log in offline later.
   */
  async cacheCredential(username: string, password: string, token: string): Promise<void> {
    const normalizedUsername = username.trim().toLowerCase();
    const passwordHash = await sha256Hex(password, normalizedUsername);
    const docId = this.docId(normalizedUsername);
    const existing = await this.tryGet(docId);

    await this.db.put({
      _id: docId,
      _rev: existing?._rev,
      username: normalizedUsername,
      passwordHash,
      token,
      cachedAt: new Date().toISOString()
    });
  }

  /**
   * Validates credentials against the local cache. Returns the cached
   * Bearer token if the username/password match a previous successful
   * online login, or null if there's no match (unknown user, wrong
   * password, or nothing has ever been cached for this user).
   */
  async verifyOffline(username: string, password: string): Promise<string | null> {
    const normalizedUsername = username.trim().toLowerCase();
    const doc = await this.tryGet(this.docId(normalizedUsername));
    if (!doc) {
      return null;
    }

    const passwordHash = await sha256Hex(password, normalizedUsername);
    if (passwordHash !== doc.passwordHash) {
      return null;
    }

    return doc.token;
  }

  /** Removes any cached credential for this username (e.g. on explicit account removal). */
  async clearCredential(username: string): Promise<void> {
    const docId = this.docId(username);
    const existing = await this.tryGet(docId);
    if (existing) {
      await this.db.remove(docId, existing._rev);
    }
  }

  private docId(username: string): string {
    return `${DOC_PREFIX}${username.trim().toLowerCase()}`;
  }

  private async tryGet(docId: string): Promise<CredentialDoc | null> {
    try {
      return await this.db.get(docId);
    } catch {
      return null;
    }
  }
}
