import { defaultApiUrl, forwardAuthToApi } from '../../../lib/api-proxy';

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function handle(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  return forwardAuthToApi(request, path, process.env.API_URL ?? defaultApiUrl);
}

export { handle as GET, handle as POST };
