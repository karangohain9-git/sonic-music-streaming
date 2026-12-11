import { z } from 'zod'

export const createPlaylistSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Playlist name must be at least 2 characters')
    .max(50, 'Playlist name must be 50 characters or less'),
  description: z
    .string()
    .trim()
    .max(160, 'Description must be 160 characters or less')
    .optional(),
})

export type CreatePlaylistInput = z.infer<typeof createPlaylistSchema>
