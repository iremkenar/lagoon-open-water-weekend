import { defaultApiUrl, forwardToApi } from '../../../lib/api-proxy';

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function handle(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  return forwardToApi(request, path, process.env.API_URL ?? defaultApiUrl);
}

export { handle as GET, handle as POST };
