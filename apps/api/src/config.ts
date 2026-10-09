export const defaultPort = 4000;

export function parsePort(value: string | undefined): number {
  if (value === undefined || value === '') return defaultPort;
  if (!/^\d+$/.test(value)) throw new Error(`Invalid PORT "${value}": expected a whole number`);
  const port = Number(value);
  if (port > 65535) throw new Error(`Invalid PORT "${value}": expected 0 to 65535`);
  return port;
}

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
