import { z } from 'zod'

const id = z.number().int().positive()

const editableFields = {
  title: z.string().trim().min(1).max(200),
  stream_url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }).max(500),
  platform: z.enum(['youtube', 'twitch', 'other']),
  scheduled_at: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value)))
    .nullable(),
}

export const newStreamSchema = z.object({
  ...editableFields,
  platform: editableFields.platform.default('youtube'),
  scheduled_at: editableFields.scheduled_at.default(null),
  game_id: id.nullable().default(null),
})

export const streamPatchSchema = z
  .object({ id, ...z.object(editableFields).partial().shape })
  .refine(({ id: _id, ...fields }) => Object.keys(fields).length > 0)

export const streamIdSchema = z.object({ id })
