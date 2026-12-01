import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApiRequest } from './shared/handler';

interface VercelReq extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes extends ServerResponse {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  const rawUrl = req.url ?? '/api/health';
  const url = new URL(rawUrl, 'https://localhost');

  const query: Record<string, string | undefined> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress ?? 'vercel';

  const result = await handleApiRequest({
    method: req.method ?? 'GET',
    path: url.pathname,
    query,
    clientIp,
  });

  Object.entries(result.headers).forEach(([k, v]) => {
    res.setHeader(k, v);
  });

  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}
