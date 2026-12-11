import { client } from './client'

/** docs/api-samples/banks.list.json: `[{ code, name }]` sorted by name (374 entries, cached 24h). */
export interface Bank {
  code: string
  name: string
}

export const banksApi = {
  list: () => client.get<Bank[]>('/banks').then((r) => r.data),
}
