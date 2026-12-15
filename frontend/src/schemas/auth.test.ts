import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema } from './auth'

const validRegistration = {
  username: 'customer1',
  email: 'customer1@example.com',
  password: 'TestPassword123',
  confirmPassword: 'TestPassword123',
}

describe('Authentication validation', () => {
  it('accepts valid login credentials', () => {
    expect(loginSchema.safeParse({
      username: 'customer1',
      password: 'TestPassword123',
    }).success).toBe(true)
  })

  it('rejects empty login credentials', () => {
    expect(loginSchema.safeParse({
      username: '',
      password: '',
    }).success).toBe(false)
  })

  it('accepts valid registration data', () => {
    expect(registerSchema.safeParse(
      validRegistration,
    ).success).toBe(true)
  })

  it('rejects invalid email', () => {
    expect(registerSchema.safeParse({
      ...validRegistration,
      email: 'incorrect-email',
    }).success).toBe(false)
  })

  it('rejects a short password', () => {
    expect(registerSchema.safeParse({
      ...validRegistration,
      password: '123',
      confirmPassword: '123',
    }).success).toBe(false)
  })

  it('rejects mismatched passwords', () => {
    expect(registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: 'DifferentPassword',
    }).success).toBe(false)
  })
})
