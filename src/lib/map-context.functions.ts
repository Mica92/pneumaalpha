import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const input = z
  .object({
    node: z.string().trim().min(1).max(220),
    query: z.string().trim().min(1).max(1200),
    lang: z.enum(["es", "en"]).default("es"),
  })
  .strict();
const teacherInput = input.extend({ course: z.string().uuid() });
export const retrievePersonalMap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => input.parse(v))
  .handler(async ({ context, data }) => {
    const { personalContext } = await import("./map-context.server");
    return personalContext(context, data);
  });
export const retrieveCourseMap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => teacherInput.parse(v))
  .handler(async ({ context, data }) => {
    const { courseContext } = await import("./map-context.server");
    return courseContext(context, data);
  });

export const askMap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    input
      .extend({ course: z.string().uuid().optional(), allowAI: z.boolean().default(false) })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const { personalContext, courseContext, readCourseContext } =
      await import("./map-context.server");
    const { respond, coverage, coverageQuery } = await import("./map-dialogue.server");
    if (data.course && coverageQuery(data.query)) {
      const { entries, map, title } = await readCourseContext(context, {
        ...data,
        course: data.course,
      });
      return coverage(data, entries, map.marks, title);
    }
    const packet = data.course
      ? await courseContext(context, { ...data, course: data.course })
      : await personalContext(context, data);
    return respond(
      data,
      packet,
      !!data.course,
      data.allowAI,
      async ({ system, prompt, maxOutputTokens, maxRetries }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) throw Error("UNAVAILABLE");
        const { createLovableAiGatewayProvider } = await import("./ai-gateway");
        const { generateText } = await import("ai");
        const { detectSafety, crisisDirective, offDomainDirective } = await import("./safety");
        const flag = detectSafety(data.query);
        const directive =
          flag === "crisis"
            ? crisisDirective(data.lang)
            : flag === "off_domain"
              ? offDomainDirective(data.lang)
              : "";
        if (data.course) {
          const { consumeQuota } = await import("./docente/ai-helpers");
          await consumeQuota(context.supabase, context.userId, "map_question");
        }
        const result = await generateText({
          model: createLovableAiGatewayProvider(key)("google/gemini-3-flash-preview"),
          system: system + " " + directive,
          prompt,
          maxOutputTokens,
          maxRetries,
          temperature: 0.2,
          abortSignal: AbortSignal.timeout(25000),
        });
        return result.text;
      },
    );
  });
