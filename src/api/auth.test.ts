import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { authApi } from './auth'
import { BOOT_TIMEOUT_MS, client, retryPolicy } from './client'
import { ERROR_CODES } from './errors'

/** The boot check must fail fast and loudly: it is the only request that gates the first render. */
describe('authApi.me', () => {
  const configs: InternalAxiosRequestConfig[] = []
  function answerWith(data: unknown, networkError = false) {
    const adapter: AxiosAdapter = async (config) => {
      configs.push(config)
      if (networkError) throw new AxiosError('Network Error', 'ERR_NETWORK', config)
      return { status: 200, statusText: '', data, headers: {}, config }
    }
    client.defaults.adapter = adapter
  }
  beforeEach(() => {
    configs.length = 0
    retryPolicy.baseDelayMs = 0
  })
  afterEach(() => {
    retryPolicy.baseDelayMs = 300
  })

  it('uses the boot timeout and never retries automatically', async () => {
    answerWith(null, true)
    await expect(authApi.me()).rejects.toMatchObject({ code: ERROR_CODES.NETWORK, network: true })
    expect(configs).toHaveLength(1)
    expect(configs[0]?.timeout).toBe(BOOT_TIMEOUT_MS)
  })

  it('rejects a 200 whose body is not a session (e.g. the SPA fallback page)', async () => {
    answerWith('<!doctype html><html></html>')
    await expect(authApi.me()).rejects.toMatchObject({ code: ERROR_CODES.INVALID_RESPONSE })
    answerWith({ message: 'ok' })
    await expect(authApi.me()).rejects.toMatchObject({ code: ERROR_CODES.INVALID_RESPONSE })
  })

  it('returns a well-formed session', async () => {
    const body = { user: { id: 'u1' }, onboarding: { nextStep: 'dashboard' } }
    answerWith(body)
    await expect(authApi.me()).resolves.toEqual(body)
  })
})
