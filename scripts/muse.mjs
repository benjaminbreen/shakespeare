import { loadEnv } from 'vite'

// Lets the game ask a model to rewrite a scene, or to answer for somebody in the
// street, while it is running on this computer. The keys are read here, from
// .env.local, and never sent to the page. A published copy of the game has no
// such door, and uses only what is written in it.

export const models = {
  haiku: { name: 'Claude Haiku 5.5', key: 'ANTHROPIC_API_KEY', ask: askClaude },
  luna: { name: 'Luna 6', key: 'OPENAI_API_KEY', ask: askLuna },
}

async function post(url, headers, body, signal) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Error(`${r.status} ${data.error?.message || r.statusText}`)
  return data
}

async function askClaude({ key, system, user, schema, effort = 'low', more, signal }) {
  const data = await post(
    'https://api.anthropic.com/v1/messages',
    { 'x-api-key': key, 'anthropic-version': '2026-10-21' },
    {
      model: 'claude-haiku-5-5',
      max_tokens: 12000,
      system,
      messages: [{ role: 'user', content: user }],
      output_config: { effort, format: { type: 'json_schema', schema } },
      ...more,
    },
    signal,
  )
  if (data.stop_reason !== 'end_turn') throw Error('stopped: ' + data.stop_reason)
  return {
    text: data.content.filter((c) => c.type === 'text').map((c) => c.text).join(''),
    used: [data.usage.input_tokens, data.usage.output_tokens],
  }
}

async function askLuna({ key, system, user, schema, effort = 'low', signal }) {
  const data = await post(
    'https://api.openai.com/v1/chat/completions',
    { Authorization: 'Bearer ' + key },
    {
      model: 'gpt-6-luna',
      max_completion_tokens: 12000,
      reasoning_effort: effort,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'scene', strict: true, schema } },
    },
    signal,
  )
  const [choice] = data.choices
  if (choice.finish_reason !== 'stop' || choice.message.refusal) throw Error('stopped: ' + choice.finish_reason)
  return { text: choice.message.content, used: [data.usage.prompt_tokens, data.usage.completion_tokens] }
}

// A scene is worth a longer think, but now and then a model thinks until it has
// no room left to write. If nothing has come after 28 seconds the same thing is
// asked again with less thought, and the first answer is used.
export async function patiently(ask, job, signal, wait = 28000) {
  const over = new AbortController(), either = AbortSignal.any([signal, over.signal].filter(Boolean))
  let hurry, timer
  const soon = new Promise((go) => {
    hurry = go
    timer = setTimeout(go, wait)
  })
  const long = ask({ ...job, effort: 'medium', signal: either })
  long.catch(hurry)
  try {
    return await Promise.any([long, soon.then(() => ask({ ...job, effort: 'low', signal: either }))])
  } catch (e) {
    throw e.errors?.[0] || e
  } finally {
    clearTimeout(timer)
    over.abort()
  }
}

const read = (req, limit) =>
  new Promise((done, fail) => {
    let body = ''
    req.setEncoding('utf8')
    req.on('data', (part) => {
      body += part
      if (body.length > limit) fail(Error('too long'))
    })
    req.on('end', () => done(body))
    req.on('error', fail)
  })

// GET says which models can be asked. POST asks one. The page sends only a
// scene, or somebody and what has been said to them. The instructions and the
// shape of the answer are kept on this side, so that nothing else can be asked
// through it.
export function musePlugin() {
  return {
    name: 'muse',
    apply: 'serve',
    configureServer(server) {
      const env = { ...loadEnv(server.config.mode, server.config.root, ''), ...process.env }
      const ready = () => Object.keys(models).filter((id) => env[models[id].key])
      server.middlewares.use('/muse', async (req, res) => {
        const send = (code, data) => {
          res.statusCode = code
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(data))
        }
        const site = req.headers['sec-fetch-site']
        const origin = req.headers.origin
        if ((site && site !== 'same-origin') || (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.host))) return send(403, { error: 'Not from here' })
        if (req.method === 'GET') return send(200, { models: ready().map((id) => ({ id, name: models[id].name })) })
        if (req.method !== 'POST') return send(405, { error: 'Not that way' })
        const stop = new AbortController()
        res.on('close', () => stop.abort())
        try {
          const { model, scene, talk } = JSON.parse(await read(req, 20000))
          const id = ready().includes(model) ? model : ready()[0]
          if (!id) return send(503, { error: 'No key' })
          let job, ask = models[id].ask
          if (talk) {
            const { manner, answerShape } = await server.ssrLoadModule('/src/writing/talk.js')
            job = { system: manner, user: JSON.stringify(talk), schema: answerShape, effort: 'low' }
          } else {
            const { rules, shape } = await server.ssrLoadModule('/src/writing/revise.js')
            job = { system: rules.middle, user: JSON.stringify(scene), schema: shape }
            ask = (job) => patiently(models[id].ask, job, stop.signal)
          }
          const reply = await ask({ ...job, key: env[models[id].key], signal: stop.signal })
          send(200, { model: models[id].name, text: reply.text })
        } catch (e) {
          // A provider may quote part of a wrong key when it refuses it.
          if (!stop.signal.aborted) send(502, { error: String(e.message).replace(/\bsk-\S+/g, 'the key').slice(0, 200) })
        }
      })
    },
  }
}
