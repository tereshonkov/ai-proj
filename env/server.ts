import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

export const serverEnv = createEnv({
  server: {
    SUPABASE_SECRET_KEY: z
      .string()
      .min(1)
      .startsWith("sb_secret_", "SUPABASE_SECRET_KEY must be a valid Supabase secret key"),
    ANTHROPIC_API_KEY: z
      .string()
      .min(1)
      .startsWith("sk-ant-", "ANTHROPIC_API_KEY must be a valid Anthropic API key"),
    OPENAI_API_KEY: z
      .string()
      .min(1)
      .startsWith("sk-proj--", "OPENAI_API_KEY must be a valid Anthropic API key"),
  },
  runtimeEnv: {
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  },
});
