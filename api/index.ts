import type { IncomingMessage, ServerResponse } from 'node:http';
import apiHandler from '../server/api.js';

// Keep raw request stream so JSON and 2 MB base64 image uploads pass through verbatim.
export const config = {
  api: {
    bodyParser: false,
  },
};

type VercelReq = IncomingMessage & { body?: unknown };

async function readRequestBody(req: VercelReq): Promise<Buffer | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  if (chunks.length > 0) return Buffer.concat(chunks);

  // Fallback if an upstream runtime already consumed and parsed req.body.
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }
  return undefined;
}

export default async function handler(req: VercelReq, res: ServerResponse): Promise<void> {
  try {
    const protoHeader = req.headers['x-forwarded-proto'];
    const proto = Array.isArray(protoHeader)
      ? protoHeader[0]
      : (protoHeader || 'https').split(',')[0].trim();
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost';

    const url = new URL(req.url || '/api', `${proto}://${host}`);
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const v of value) headers.append(key, v);
      } else if (typeof value === 'string') {
        headers.set(key, value);
      }
    }

    const body = await readRequestBody(req);
    const webRequest = new Request(url.toString(), {
      method: req.method || 'GET',
      headers,
      body: body ? new Uint8Array(body) : undefined,
    });

    const webResponse = await apiHandler(webRequest);
    res.statusCode = webResponse.status;

    const setCookies =
      typeof webResponse.headers.getSetCookie === 'function'
        ? webResponse.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader('set-cookie', setCookies);
    }

    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') return;
      res.setHeader(key, value);
    });

    const contentType = webResponse.headers.get('content-type') || '';
    if (contentType.includes('text/event-stream') && webResponse.body) {
      const reader = webResponse.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) res.write(value);
        }
      } finally {
        res.end();
      }
      return;
    }

    const payload = Buffer.from(await webResponse.arrayBuffer());
    res.end(payload);
  } catch (err) {
    console.error('[between-vercel-api]', err);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Server error while reaching your space.' }));
  }
}
