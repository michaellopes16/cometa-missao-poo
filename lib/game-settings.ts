import { z } from "zod";
export const settingsSchema = z
  .object({
    topics: z
      .array(
        z.enum([
          "fundamentos",
          "encapsulamento",
          "construtores",
          "relacoes",
          "heranca",
        ]),
      )
      .min(1)
      .max(5)
      .transform((a) => [...new Set(a)]),
    questionSubjects: z.array(z.string().trim().min(1).max(64)).min(1).max(50).transform(a => [...new Set(a)]).optional(),
    roundSeconds: z.number().int().min(30).max(300),
    maxRounds: z.number().int().min(5).max(50),
    winMin: z.number().int().min(1).max(6),
    winMax: z.number().int().min(1).max(6),
    loseMin: z.number().int().min(0).max(4),
    loseMax: z.number().int().min(0).max(4),
    capacity: z.number().int().min(1).max(40),
  })
  .refine(
    (v) => v.winMin <= v.winMax && v.loseMin <= v.loseMax,
    "Intervalos de movimento inválidos.",
  );
