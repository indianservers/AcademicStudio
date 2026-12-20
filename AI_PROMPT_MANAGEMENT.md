# AI PROMPT MANAGEMENT

Configure OPENAI_API_KEY and AI_ALLOWED_UIDS (comma-separated Firebase user IDs) as server-only Vercel variables. AI_MODEL is optional and defaults to gpt-4.1-mini. Redeploy and sign in with an allowed account. Plain Vite serves the client only. Use a Vercel function environment for /api/draft. Keep provider secrets out of VITE variables.

api/draft.js validates Firebase identity and checks the allowlist. bank/generation.js names v1 question, solution, resource and translation prompts. Review data sharing before sending evidence. History tracks successful operations and available usage. No central budget enforcement, immutable accounting, prompt admin console or provider failover is installed.
