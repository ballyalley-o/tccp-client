import { validPassword } from 'lib/admin/contracts'
import { z }      from 'zod'
import { transl } from 'lib/tool'

export const loginSchema = z.object({
  email   : z.email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

const optionalNameSchema = z.string().trim().max(60)

export const registerSchema = loginSchema.extend({
  firstname   : z.string().trim().min(3, transl('validation.default.min_length', { field: 'firstname', value: '?', min: 3 })).max(60),
  lastname    : optionalNameSchema,
  username    : z.string().trim().min(3, transl('validation.default.min_length', { field: 'username', value: '?', min: 3})).max(60).regex(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, underscores, dots or hyphens'),
  password    : z.string().refine(validPassword, 'Use at least 12 characters and at most 72 UTF-8 bytes'),
})

export type LoginFormValues    = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>

