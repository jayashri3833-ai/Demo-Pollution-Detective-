/**
 * Namespaced console logger utility for consistent diagnostics.
 */

export function createLogger(namespace, enabled = true) {
  const prefix = `[G0500:${namespace}]`;
  return {
    info(...args) {
      if (enabled) console.info(prefix, ...args);
    },
    warn(...args) {
      if (enabled) console.warn(prefix, ...args);
    },
    error(...args) {
      console.error(prefix, ...args);
    },
  };
}
