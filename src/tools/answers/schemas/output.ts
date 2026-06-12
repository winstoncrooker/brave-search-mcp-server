import { z } from 'zod';

const ChoicesSchema = z.array(
  z.object({
    delta: z.object({
      role: z.literal('assistant').optional(),
      content: z.string(),
    }),
    finish_reason: z.enum(['stop', 'length']).optional(),
  })
);

const UsageSchema = z.object({
  completion_tokens: z.number().int(),
  prompt_tokens: z.number().int(),
  total_tokens: z.number().int(),
  completion_tokens_details: z
    .object({
      reasoning_tokens: z.number().int().optional(),
    })
    .optional(),
});

export const AnswersResponseChunkSchema = z.object({
  model: z.enum(['brave-pro', 'brave']),
  system_fingerprint: z.string().optional(),
  choices: ChoicesSchema.optional(),
  created: z.number(),
  id: z.string(),
  object: z.literal('chat.completion.chunk').optional(),
  usage: UsageSchema.optional(),
});

export type AnswersResponse = z.infer<typeof AnswersResponseChunkSchema>;
