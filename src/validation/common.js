import { z } from "zod";

export const matchIdParamSchema = z.object({
    matchId: z.string().uuid(),
});