import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../i18n', () => ({ validationError: (detail: unknown) => 'validation:' + JSON.stringify(detail) }));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fetchMock = vi.fn<typeof fetch>();
const expired = vi.fn();
let client: typeof import('./api');

const calls = (url: string) => fetchMock.mock.calls.filter(([target]) => target === url);
const authorization = (call: Parameters<typeof fetch>) => new Headers(call[1]?.headers).get('Authorization');

/** Protected endpoints accept only `valid`; the refresh endpoint answers with `refresh`. */
function serve(valid: string, refresh: () => Response | Promise<Response>) {
  fetchMock.mockImplementation(async (url, options) => {
    if (url === '/api/auth/refresh') return refresh();
    return new Headers(options?.headers).get('Authorization') === `Bearer ${valid}` ? json({ url }) : json({ detail: 'Expired' }, 401);
  });
}

beforeEach(async () => {
  // The module keeps the token and the pending refresh in memory, so each test loads a fresh copy.
  vi.resetModules();
  fetchMock.mockReset();
  expired.mockReset();
  const target = new EventTarget();
  target.addEventListener('session-expired', expired);
  vi.stubGlobal('window', target);
  vi.stubGlobal('fetch', fetchMock);
  client = await import('./api');
});
afterEach(() => vi.unstubAllGlobals());

describe('requests', () => {
  it('sends JSON with the session cookie and bearer token', async () => {
    fetchMock.mockResolvedValue(json({ id: 1 }));
    client.setToken('token');
    await expect(client.api('/skills', { method: 'POST', body: { level: 2 } })).resolves.toEqual({ id: 1 });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/skills');
    expect(options).toMatchObject({ method: 'POST', credentials: 'include', body: '{"level":2}' });
    expect(authorization(fetchMock.mock.calls[0])).toBe('Bearer token');
  });

  it('returns null for 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(client.api('/skills/1', { method: 'DELETE' })).resolves.toBeNull();
  });
});

describe('token refresh', () => {
  it('refreshes once and repeats the request with the new token', async () => {
    serve('new', () => json({ access_token: 'new' }));
    client.setToken('old');
    await expect(client.api('/profile')).resolves.toEqual({ url: '/api/profile' });
    expect(calls('/api/profile').map(authorization)).toEqual(['Bearer old', 'Bearer new']);
    expect(calls('/api/auth/refresh')).toHaveLength(1);
    expect(expired).not.toHaveBeenCalled();
  });

  it('shares one refresh between parallel requests', async () => {
    let release!: (response: Response) => void;
    serve('new', () => new Promise<Response>(resolve => { release = resolve; }));
    client.setToken('old');
    const pending = Promise.all([client.api('/profile'), client.api('/jobs'), client.api('/skills')]);
    await vi.waitFor(() => expect(calls('/api/auth/refresh')).toHaveLength(1));
    // Let the other 401 responses reach the refresh step before it finishes.
    await new Promise(resolve => setTimeout(resolve, 10));
    release(json({ access_token: 'new' }));
    await expect(pending).resolves.toHaveLength(3);
    expect(calls('/api/auth/refresh')).toHaveLength(1);
  });

  it('starts a new refresh after the previous one has finished', async () => {
    fetchMock.mockImplementation(async () => json({ access_token: 'new' }));
    await client.refreshSession();
    await client.refreshSession();
    expect(calls('/api/auth/refresh')).toHaveLength(2);
  });

  it('does not loop when the repeated request is rejected again', async () => {
    serve('never issued', () => json({ access_token: 'new' }));
    await expect(client.api('/profile')).rejects.toThrow('Expired');
    expect(calls('/api/profile')).toHaveLength(2);
    expect(calls('/api/auth/refresh')).toHaveLength(1);
  });

  it('does not refresh when an auth endpoint returns 401', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'Invalid email or password' }, 401));
    await expect(client.api('/auth/login', { method: 'POST' })).rejects.toThrow('Invalid email or password');
    expect(calls('/api/auth/refresh')).toHaveLength(0);
  });

  it('reports an expired session and drops the token when refresh fails', async () => {
    serve('new', () => json({}, 401));
    client.setToken('old');
    await expect(client.api('/profile')).rejects.toThrow('errors.sessionExpired');
    expect(expired).toHaveBeenCalledTimes(1);

    fetchMock.mockClear();
    fetchMock.mockResolvedValue(json({}));
    await client.api('/jobs');
    expect(authorization(fetchMock.mock.calls[0])).toBeNull();
  });
});

describe('error mapping', () => {
  it('reports a timeout and keeps the original error as the cause', async () => {
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options!.signal!.addEventListener('abort', () => reject(options!.signal!.reason));
    }));
    const error = await client.api('/jobs', { timeoutMs: 5 }).catch(reason => reason);
    expect(error).toMatchObject({ message: 'errors.timeout', cause: { name: 'TimeoutError' } });
  });

  it('reports a network failure and keeps the original error as the cause', async () => {
    const cause = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValue(cause);
    const error = await client.api('/jobs').catch(reason => reason);
    expect(error.message).toBe('errors.network');
    expect(error.cause).toBe(cause);
  });

  it.each([
    ['a text detail', json({ detail: 'Not found' }, 404), 'Not found'],
    ['validation details', json({ detail: [{ type: 'missing' }] }, 422), 'validation:[{"type":"missing"}]'],
    ['a response that is not JSON', new Response('<html>', { status: 502 }), 'errors.request'],
  ])('maps %s', async (_name, response, message) => {
    fetchMock.mockResolvedValue(response);
    await expect(client.api('/jobs/1')).rejects.toThrow(message);
  });
});
