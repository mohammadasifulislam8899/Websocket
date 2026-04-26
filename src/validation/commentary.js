import { z } from "zod";

/**
 * GET /commentary?limit=50
 */
export const listCommentaryQuerySchema = z.object({
    limit: z
        .coerce
        .number()
        .int()
        .positive()
        .max(100)
        .optional()
});


/**
 * POST /commentary
 */
export const createCommentarySchema = z.object({
    matchId: z
        .string()
        .uuid(),

    minute: z
        .coerce
        .number()
        .int()
        .nonnegative(),

    sequence: z
        .coerce
        .number()
        .int()
        .nonnegative(),

    // schema says integer
    period: z
        .coerce
        .number()
        .int()
        .nonnegative(),

    eventType: z
        .string()
        .min(1),

    actor: z
        .string()
        .min(1)
        .optional(),

    team: z
        .string()
        .min(1)
        .optional(),

    message: z
        .string()
        .min(1, "message is required"),

    metadata: z
        .record(z.any())
        .optional(),

    tags: z
        .array(z.string())
        .optional()
});