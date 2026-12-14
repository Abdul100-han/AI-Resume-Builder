// Gemini client for AI writing help. Runs on the server only: the API key never
// reaches the browser bundle.
import { GoogleGenAI } from '@google/genai'

// Fast, non-"thinking" model that Google offers to new API keys (gemini-2.5-flash is
// closed to new users). Override with GEMINI_MODEL in server/.env.
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

// An error with an HTTP status and a message the student can act on.
export class AiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

let warnedLegacy = false

function apiKey() {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (key) return key
  // Transition: older setups kept the key under the old client-side name in server/.env.
  // It is read here on the server only; Vite never sees server/.env.
  const legacy = process.env.GOOGLE_AI_API_KEY?.trim() || process.env.VITE_GOOGLE_AI_API_KEY?.trim()
  if (legacy && !warnedLegacy) {
    warnedLegacy = true
    console.warn('[ai] Using the legacy Gemini key variable. Rename it to GEMINI_API_KEY in server/.env.')
  }
  return legacy || ''
}

export const aiModel = () => process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL

let cached = { key: '', client: null }
function client(key) {
  if (cached.key !== key) cached = { key, client: new GoogleGenAI({ apiKey: key }) }
  return cached.client
}

// Gemini/SDK error -> status + message. Never 401: the browser treats 401 as "signed out".
function explain(error, model) {
  const status = Number(error?.status) || 0
  const text = String(error?.message || '')
  if (/api key not valid|api_key_invalid|invalid api key/i.test(text)) {
    return new AiError(502, 'Gemini rejected the API key. Check GEMINI_API_KEY in server/.env, then restart the API.')
  }
  if (status === 401 || status === 403) {
    return new AiError(502, 'Gemini refused the request. Check that GEMINI_API_KEY is valid and the Gemini API is enabled for it.')
  }
  if (status === 404) {
    // Google's 404 often names the replacement, e.g. "...use models/gemini-3.5-flash-lite...".
    const suggested = text.match(/use models\/([\w.-]+)/i)?.[1]
    const alternative = suggested || (model === DEFAULT_MODEL ? '' : DEFAULT_MODEL)
    return new AiError(502, `The Gemini model "${model}" is not available to this API key.${alternative ? ` Set GEMINI_MODEL=${alternative} in server/.env` : ' Set GEMINI_MODEL in server/.env to a current model'}, then restart the API.`)
  }
  if (status === 429) {
    return new AiError(429, 'The Gemini usage limit was reached. Wait a minute and try again.')
  }
  if (status >= 500) {
    return new AiError(502, 'Gemini is unavailable right now. Try again in a moment.')
  }
  if (status === 400) {
    return new AiError(502, 'Gemini could not process this request. Try again, or shorten very long CV sections.')
  }
  return new AiError(502, 'Could not reach Gemini. Check the server\'s internet connection and try again.')
}

// Returns the model's text. Throws AiError with a clear message on every failure,
// including an empty or blocked answer: never a silent empty result.
// maxOutputTokens also covers a model's hidden "thinking", so it is generous; the prompts
// themselves keep the visible answer short.
export async function generateText(prompt, { json = false, schema, temperature = 0.7, maxOutputTokens = 2048 } = {}) {
  const key = apiKey()
  if (!key) {
    throw new AiError(503, 'AI writing is not set up on the server. Add GEMINI_API_KEY to server/.env (or the Vercel project settings), then restart the API.')
  }
  const model = aiModel()
  const config = {
    temperature,
    maxOutputTokens,
    ...(json && { responseMimeType: 'application/json', ...(schema && { responseJsonSchema: schema }) }),
    // 2.5 Flash "thinks" by default and that counts against maxOutputTokens; short CV
    // text does not need it, and turning it off keeps answers fast and complete.
    ...(model.startsWith('gemini-2.5-flash') && { thinkingConfig: { thinkingBudget: 0 } }),
  }

  let response
  try {
    response = await client(key).models.generateContent({ model, contents: prompt, config })
  } catch (error) {
    console.error('[ai] Gemini request failed', { model, status: error?.status, message: error?.message })
    throw explain(error, model)
  }

  const finish = response?.candidates?.[0]?.finishReason
  if (finish === 'MAX_TOKENS') {
    // A cut-off answer is not shown as if it were complete.
    console.error('[ai] Gemini answer was cut off', { model, usage: response?.usageMetadata })
    throw new AiError(502, `Gemini's answer was cut off before it finished. Try again${model === DEFAULT_MODEL ? '' : `, or set GEMINI_MODEL=${DEFAULT_MODEL} in server/.env`}.`)
  }

  const text = response?.text?.trim()
  if (!text) {
    const finishReason = response?.candidates?.[0]?.finishReason
    const blockReason = response?.promptFeedback?.blockReason
    console.error('[ai] Gemini returned no text', { model, finishReason, blockReason })
    if (blockReason || finishReason === 'SAFETY') {
      throw new AiError(502, 'Gemini declined to write this text. Edit the CV details and try again.')
    }
    throw new AiError(502, 'Gemini returned an empty answer. Try again.')
  }
  return text
}
