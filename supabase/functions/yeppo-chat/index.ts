import { createClient } from 'npm:@supabase/supabase-js@2.119.0'
import { yeppoChatHandler, type BrainProvider } from './handler.ts'

/**
 * Enabled only when the HF_TOKEN secret exists. Uses Hugging Face Inference
 * Providers (OpenAI-compatible router), which includes free monthly credits.
 * YEPPO_AI_MODEL can switch to another open model without a code change.
 */
function provider(): BrainProvider | null {
  const token = Deno.env.get('HF_TOKEN')
  if (!token) return null
  const model = Deno.env.get('YEPPO_AI_MODEL') || 'meta-llama/Llama-3.1-8B-Instruct'
  return {
    async reply(messages) {
      const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 160, temperature: 0.8 }),
        signal: AbortSignal.timeout(12_000),
      })
      if (!response.ok) return null
      const body = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> }
      const content = body.choices?.[0]?.message?.content
      return typeof content === 'string' ? content : null
    },
  }
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve(yeppoChatHandler({
  provider: provider(),
  verify: async token => {
    const { data, error } = await admin.auth.getUser(token)
    return error || !data.user ? null : { id: data.user.id, anonymous: data.user.is_anonymous === true }
  },
}))
