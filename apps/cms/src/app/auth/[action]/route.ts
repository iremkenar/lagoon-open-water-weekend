import { defaultApiUrl, forwardAuthToApi } from '../../../lib/api-proxy';

interface RouteContext {
  params: Promise<{ action: string }>;
}

async function handle(request: Request, { params }: RouteContext): Promise<Response> {
  const { action } = await params;
  return forwardAuthToApi(request, action, process.env.API_URL ?? defaultApiUrl);
}

export { handle as GET, handle as POST };
