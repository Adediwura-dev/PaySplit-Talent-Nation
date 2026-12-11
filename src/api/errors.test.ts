import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { ERROR_CODES, normalizeError } from './errors'

function axiosError(status: number | undefined, data?: unknown, code?: string) {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  const response =
    status === undefined ? undefined : { status, data, statusText: '', headers: {}, config }
  return new AxiosError('boom', code, config, undefined, response)
}

describe('normalizeError', () => {
  it('maps NestJS validation arrays to field errors with readable labels', () => {
    const err = normalizeError(
      axiosError(400, {
        statusCode: 400,
        error: 'Bad Request',
        message: ['firstName should not be empty', 'email must be an email'],
      }),
    )
    expect(err.status).toBe(400)
    expect(err.code).toBe(ERROR_CODES.VALIDATION)
    expect(err.fieldErrors).toEqual({
      firstName: 'First name should not be empty',
      email: 'Email must be an email',
    })
    expect(err.message).toBe('First name should not be empty')
  })

  it('keeps the backend business code and extra details', () => {
    const err = normalizeError(
      axiosError(401, {
        statusCode: 401,
        code: 'ACCOUNT_SETUP_INCOMPLETE',
        message: 'Finish setup',
        resendAvailableInSeconds: 60,
      }),
    )
    expect(err.code).toBe('ACCOUNT_SETUP_INCOMPLETE')
    expect(err.message).toBe('Finish setup')
    expect(err.details).toEqual({ resendAvailableInSeconds: 60 })
  })

  it('flags network failures and timeouts', () => {
    expect(normalizeError(axiosError(undefined))).toMatchObject({
      status: 0,
      code: ERROR_CODES.NETWORK,
      network: true,
    })
    expect(normalizeError(axiosError(undefined, undefined, 'ECONNABORTED'))).toMatchObject({
      code: ERROR_CODES.TIMEOUT,
      network: true,
    })
  })

  it('reports offline when the browser says so', () => {
    const spy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    expect(normalizeError(axiosError(undefined))).toMatchObject({
      code: ERROR_CODES.OFFLINE,
      offline: true,
    })
    spy.mockRestore()
  })

  it('falls back to a generic message for unknown values', () => {
    expect(normalizeError('nope')).toMatchObject({ code: ERROR_CODES.UNKNOWN })
    expect(normalizeError(new Error('custom')).message).toBe('custom')
  })
})
