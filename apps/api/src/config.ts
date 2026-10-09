export const defaultPort = 4000;

// Reads the port from an environment value. A missing value gives the default, and any
// other value must be a whole number from 0 to 65535, so a typo fails at start-up instead
// of silently listening on a random port.
export function parsePort(value: string | undefined): number {
  if (value === undefined || value === '') return defaultPort;
  if (!/^\d+$/.test(value)) throw new Error(`Invalid PORT "${value}": expected a whole number`);
  const port = Number(value);
  if (port > 65535) throw new Error(`Invalid PORT "${value}": expected 0 to 65535`);
  return port;
}
