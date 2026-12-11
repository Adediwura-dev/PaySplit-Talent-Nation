import { client } from './client'
import type { Category } from './types'

/** docs/api-samples/categories.list.json: `[{ id, name, slug }]`. */
export const categoriesApi = {
  list: () => client.get<Category[]>('/categories').then((r) => r.data),
}
