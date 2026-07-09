/**
 * Minimal structured logger for the notifications package.
 *
 * Uses console.* under the hood so the package has zero external
 * logger dependency. Apps that wire Pino can replace this by passing
 * a custom logger via the dispatch options.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(msg: string, meta?: Record<string, unknown>): void;
  info(msg: string, meta?: Record<string, unknown>): void;
  warn(msg: string, meta?: Record<string, unknown>): void;
  error(msg: string, meta?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

class ConsoleLogger implements Logger {
  constructor(private readonly bindings: Record<string, unknown> = {}) {}

  debug(msg: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.debug(this.format(msg, meta));
  }
  info(msg: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.info(this.format(msg, meta));
  }
  warn(msg: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.warn(this.format(msg, meta));
  }
  error(msg: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.error(this.format(msg, meta));
  }
  child(bindings: Record<string, unknown>): Logger {
    return new ConsoleLogger({ ...this.bindings, ...bindings });
  }
  private format(msg: string, meta?: Record<string, unknown>): string {
    const all = { ...this.bindings, ...meta };
    return `[notifications] ${msg} ${Object.keys(all).length > 0 ? JSON.stringify(all) : ''}`.trim();
  }
}

export const defaultLogger: Logger = new ConsoleLogger();