import createClient from 'openapi-fetch'
import type { paths, components } from './schema'
import { authFetch } from '../auth/authFetch'

export const api = createClient<paths>({
  baseUrl: window.location.origin,
  fetch: authFetch,
})

export type Product = components['schemas']['Product']
export type Category = components['schemas']['Category']
export type Review = components['schemas']['Review']
export type ProductPage = components['schemas']['PaginatedProductList']

export type User = components['schemas']['Me']
export type Cart = components['schemas']['Cart']
export type CartItem = components['schemas']['CartItem']
export type Order = components['schemas']['Order']
export type ManagerOrder = components['schemas']['ManagerOrder']
