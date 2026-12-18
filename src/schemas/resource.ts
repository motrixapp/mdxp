import { z } from 'zod'
import { isSafeHttpHeaderName, isSafeHttpHeaderValue } from './validation.js'

// Download hosts may be IP literals or local names; z.httpUrl requires a domain.
const HttpUrl = z.url({
  protocol: /^https?$/,
  message: 'URL must be http: or https:',
})

const SafeHeaderName = z
  .string()
  .refine(isSafeHttpHeaderName, { message: 'Invalid HTTP header name' })
const SafeHeaderValue = z
  .string()
  .refine(isSafeHttpHeaderValue, { message: 'Invalid HTTP header value' })

export const CookieSchema = z.object({
  name: SafeHeaderValue,
  value: SafeHeaderValue,
  domain: SafeHeaderValue,
  path: SafeHeaderValue.default('/'),
  secure: z.boolean().default(false),
  httpOnly: z.boolean().default(false),
  sameSite: z
    .enum(['strict', 'lax', 'none', 'unspecified'])
    .default('unspecified'),
  expiresAt: z.number().optional(),
})

export const ResourceSchema = z.object({
  url: HttpUrl,
  headers: z.record(SafeHeaderName, SafeHeaderValue).default({}),
  cookies: z.array(CookieSchema).default([]),
  refererPolicy: z.string().default('strict-origin-when-cross-origin'),
})

export type Resource = z.infer<typeof ResourceSchema>
export type Cookie = z.infer<typeof CookieSchema>
