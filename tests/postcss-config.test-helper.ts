import { pathToFileURL } from 'node:url';

export async function postcssPlugins(configPath: string): Promise<string[]> {
  const loaded = (await import(/* @vite-ignore */ pathToFileURL(configPath).href)) as {
    default: { plugins: Record<string, unknown> };
  };
  return Object.keys(loaded.default.plugins);
}
