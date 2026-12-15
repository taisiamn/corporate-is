import createClient from 'openapi-fetch'
import type { paths, components } from './schema'

export const api = createClient<paths>({
  baseUrl: window.location.origin,
  fetch: (request) => globalThis.fetch(request),
})

export type Product = components['schemas']['Product']
export type Category = components['schemas']['Category']
export type Review = components['schemas']['Review']
export type ProductPage = components['schemas']['PaginatedProductList']
