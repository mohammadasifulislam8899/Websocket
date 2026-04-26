import { Router } from "express"
import { db } from "../db/db.js"
import { commentary } from "../db/schema.js"
import {
    createCommentarySchema,
    listCommentaryQuerySchema
} from "../validation/commentary.js"
import { matchIdParamSchema } from "../validation/common.js"
import { eq, asc } from "drizzle-orm"

export const commentaryRouter = Router()

const DEFAULT_LIMIT = 50

/**
 * GET /matches/:matchId/commentary
 */
commentaryRouter.get("/:matchId/commentary", async (req, res) => {

    const parsedParams = matchIdParamSchema.safeParse(req.params)

    if (!parsedParams.success) {
        return res.status(400).json({
            error: "Invalid matchId",
            details: parsedParams.error.issues,
        })
    }

    const parsedQuery = listCommentaryQuerySchema.safeParse(req.query)

    if (!parsedQuery.success) {
        return res.status(400).json({
            error: "Invalid query",
            details: parsedQuery.error.issues,
        })
    }

    const { matchId } = parsedParams.data
    const limit = parsedQuery.data.limit ?? DEFAULT_LIMIT

    try {
        const data = await db
            .select()
            .from(commentary)
            .where(eq(commentary.matchId, matchId))
            .orderBy(
                asc(commentary.minute),
                asc(commentary.sequence),
                asc(commentary.createdAt)
            )
            .limit(limit)

        return res.json({ data })

    } catch (error) {
        console.error("Get commentary error:", error)

        return res.status(500).json({
            error: "Failed to fetch commentary",
            details: error.message
        })
    }
})

/**
 * POST /matches/:matchId/commentary
 */
commentaryRouter.post("/:matchId/commentary", async (req, res) => {

    const parsedParams = matchIdParamSchema.safeParse(req.params)

    if (!parsedParams.success) {
        return res.status(400).json({
            error: "Invalid matchId",
            details: parsedParams.error.issues,
        })
    }

    const parsedBody = createCommentarySchema.safeParse(req.body)

    if (!parsedBody.success) {
        return res.status(400).json({
            error: "Invalid payload",
            details: parsedBody.error.issues,
        })
    }

    const { matchId } = parsedParams.data

    try {
        const [event] = await db
            .insert(commentary)
            .values({
                ...parsedBody.data,
                matchId,
            })
            .returning()
        if (res.app.locals.broadcastCommentary) {
            res.app.locals.broadcastCommentary(event.matchId, event)
        }
        return res.status(201).json({
            data: event,
        })

    } catch (error) {
        console.error("Create commentary error:", error)

        return res.status(500).json({
            error: "Failed to create commentary",
            details: error.message,
        })
    }
})