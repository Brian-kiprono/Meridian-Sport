import { handleApiRequest } from '../../api/shared/handler';

interface NetlifyEvent {
  httpMethod: string;
  path: string;
  rawUrl?: string;
  queryStringParameters?: Record<string, string | undefined> | null;
  headers?: Record<string, string | undefined>;
}

export const handler = async (event: NetlifyEvent) => {
  const normalizedPath = event.path
    .replace(/^\/\.netlify\/functions\/api/, '/api')
    .replace(/^\/api/, '') || '/';

  const clientIp =
    event.headers?.['x-nf-client-connection-ip'] ??
    event.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ??
    'netlify';

  const result = await handleApiRequest({
    method: event.httpMethod ?? 'GET',
    path: `/api${normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`}`,
    query: event.queryStringParameters ?? {},
    clientIp,
  });

  return {
    statusCode: result.status,
    headers: result.headers,
    body: JSON.stringify(result.body),
  };
};
