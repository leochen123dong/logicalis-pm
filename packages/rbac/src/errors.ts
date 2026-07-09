/**
 * Error types raised by the RBAC helpers.
 *
 * Kept in a separate module so that API code can import them without
 * pulling in the Casbin dependency (which is a runtime concern, not
 * an error-handling one).
 */

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
    // Preserve correct prototype chain when targeting older runtimes.
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}