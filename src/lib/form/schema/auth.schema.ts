import { validPassword } from 'lib/admin/contracts'
import { z }      from 'zod'
import { transl } from 'lib/tool'

export const loginSchema = z.object({
  email   : z.email(transl('security.email_invalid')),
  password: z.string().min(1, transl('security.password_required')),
})

const optionalNameSchema = z.string().trim().max(60)

export const registerSchema = loginSchema.extend({
  firstname   : z.string().trim().min(3, transl('validation.default.min_length', { field: transl('firstname'), value: '?', min: 3 })).max(60),
  lastname    : optionalNameSchema,
  username    : z.string().trim().min(3, transl('validation.default.min_length', { field: transl('username'), value: '?', min: 3})).max(60).regex(/^[a-zA-Z0-9_.-]+$/, transl('security.username_validation')),
  password    : z.string().refine(validPassword, transl('security.password_validation')),
})

export type LoginFormValues    = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>

