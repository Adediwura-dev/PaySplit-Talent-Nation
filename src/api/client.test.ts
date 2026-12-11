import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { client, configureClient, resolveBaseUrl, retryPolicy } from './client'

type Call = { method: string; url: string; auth: string | undefined }

function installAdapter(
  script: Array<{ status?: number; data?: unknown; networkError?: boolean }>,
) {
  const calls: Call[] = []
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const headers = AxiosHeaders.from(config.headers)
    calls.push({
      method: (config.method ?? 'get').toLowerCase(),
      url: config.url ?? '',
      auth: headers.get('Authorization') as string | undefined,
    })
    const step = script[Math.min(calls.length - 1, script.length - 1)] ?? {}
    if (step.networkError) throw new AxiosError('Network Error', 'ERR_NETWORK', config)
    const status = step.status ?? 200
    const response = { status, statusText: '', data: step.data ?? {}, headers: {}, config }
    if (status >= 400)
      throw new AxiosError('Request failed', undefined, config, undefined, response)
    return response
  }
  client.defaults.adapter = adapter
  return calls
}

describe('resolveBaseUrl', () => {
  it('appends /api/v1 exactly once', () => {
    expect(resolveBaseUrl('https://x.test')).toBe('https://x.test/api/v1')
    expect(resolveBaseUrl('https://x.test/')).toBe('https://x.test/api/v1')
    expect(resolveBaseUrl('https://x.test/api/v1')).toBe('https://x.test/api/v1')
  })
})

describe('client interceptors', () => {
  beforeEach(() => {
    retryPolicy.baseDelayMs = 0
    configureClient({ getToken: () => 'tok-123', onUnauthorized: () => {} })
  })
  afterEach(() => {
    retryPolicy.baseDelayMs = 300
  })

  it('attaches the bearer token, but never overrides an explicit Authorization header', async () => {
    const calls = installAdapter([{ data: { ok: true } }])
    await client.get('/auth/me')
    await client.post(
      '/auth/password/set',
      {},
      { headers: { Authorization: 'Bearer setup-token' } },
    )
    expect(calls[0]?.auth).toBe('Bearer tok-123')
    expect(calls[1]?.auth).toBe('Bearer setup-token')
  })

  it('retries a GET on network failure up to 2 times, then rejects with a normalised error', async () => {
    const calls = installAdapter([
      { networkError: true },
      { networkError: true },
      { data: { ok: 1 } },
    ])
    const res = await client.get('/wallets')
    expect(res.data).toEqual({ ok: 1 })
    expect(calls).toHaveLength(3)

    const failing = installAdapter([{ networkError: true }])
    await expect(client.get('/wallets')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      network: true,
    })
    expect(failing).toHaveLength(3)
  })

  it('never retries a POST on network failure', async () => {
    const calls = installAdapter([{ networkError: true }])
    await expect(client.post('/wallets/1/move', { amount: 100 })).rejects.toMatchObject({
      network: true,
    })
    expect(calls).toHaveLength(1)
  })

  it('runs the unauthorized hook on 401, except when skipAuthHandling is set', async () => {
    const onUnauthorized = vi.fn()
    configureClient({ onUnauthorized })
    installAdapter([
      {
        status: 401,
        data: { statusCode: 401, message: 'Missing or invalid Authorization header' },
      },
    ])
    await expect(client.get('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).toHaveBeenCalledOnce()
    await expect(client.post('/auth/login', {}, { skipAuthHandling: true })).rejects.toMatchObject({
      status: 401,
    })
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })
})
