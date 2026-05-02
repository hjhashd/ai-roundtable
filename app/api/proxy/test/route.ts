import { NextResponse } from 'next/server';
import { fetchWithProxy } from '@/lib/proxy/proxy-agent';

export async function POST(req: Request) {
  try {
    const { protocol, host, port, username, password } = await req.json();

    if (!host || !port) {
      return NextResponse.json(
        { connected: false, error: 'Host and port are required' },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const start = Date.now();
      const response = await fetchWithProxy('https://httpbin.org/ip', {
        enabled: true,
        protocol: protocol || 'http',
        host,
        port: Number(port),
        username,
        password,
      }, {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const latency = Date.now() - start;

      return NextResponse.json({
        connected: response.ok,
        latency,
      });
    } catch (e: any) {
      clearTimeout(timeout);
      return NextResponse.json({
        connected: false,
        error: e.name === 'AbortError' ? 'Connection timed out' : (e.message || 'Connection failed'),
      });
    }
  } catch (e: any) {
    console.error('POST /api/proxy/test error:', e);
    return NextResponse.json({ connected: false, error: e.message });
  }
}
