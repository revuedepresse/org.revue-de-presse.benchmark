import { describe, expect, it } from 'vitest';
import { createLogger } from '../src/logger.ts';

// The three publishers decide "is this a terminal?" differently — two by
// NODE_ENV, TikTok by stdout.isTTY — and TikTok takes its level from a
// validated env object rather than process.env. The factory has to serve both
// without either changing what it logs today.
describe('createLogger', () => {
  it('takes the level it is given over the environment', () => {
    expect(createLogger({ level: 'warn' }).level).toBe('warn');
  });

  it('falls back to LOG_LEVEL, then to info', () => {
    const before = process.env.LOG_LEVEL;
    try {
      process.env.LOG_LEVEL = 'debug';
      expect(createLogger().level).toBe('debug');
      delete process.env.LOG_LEVEL;
      expect(createLogger().level).toBe('info');
    } finally {
      if (before === undefined) delete process.env.LOG_LEVEL;
      else process.env.LOG_LEVEL = before;
    }
  });

  it('builds a logger whether or not pretty printing is asked for', () => {
    expect(typeof createLogger({ pretty: false }).info).toBe('function');
    expect(typeof createLogger({ pretty: true, colorize: false }).info).toBe('function');
  });
});
