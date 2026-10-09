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

// The API has no authentication, so it listens on the loopback address unless HOST says
// otherwise. HOST=0.0.0.0 makes it reachable from other machines.
export const defaultHost = '127.0.0.1';

export function parseHost(value: string | undefined): string {
  if (value === undefined || value === '') return defaultHost;
  if (/\s/.test(value)) throw new Error(`Invalid HOST "${value}": expected an address or name`);
  return value;
}

export interface ListenConfig {
  host: string;
  port: number;
}

export function readConfig(env: Record<string, string | undefined>): ListenConfig {
  return { host: parseHost(env.HOST), port: parsePort(env.PORT) };
}
