export const autoFree = 'openrouter/free'
export const isFree = (id) => id === autoFree || /^[\w.-]+\/[\w.-]+:free$/.test(id)

export function freeModels(rows) {
  return [
    ...new Set(
      rows
        .filter(
          ({ id, pricing, architecture }) =>
            id !== autoFree &&
            isFree(id) &&
            +pricing?.prompt === 0 &&
            +pricing?.completion === 0 &&
            +(pricing?.request ?? 0) === 0 &&
            (!architecture?.output_modalities || architecture.output_modalities.includes('text')),
        )
        .map((row) => row.id),
    ),
  ].sort()
}

export function bindFree(form) {
  const picker = document.getElementById('freeModels')
  const refresh = document.getElementById('refreshModels')
  const status = document.getElementById('catalogStatus')
  function sync() {
    const id = form.model.value.trim()
    if (isFree(id) && ![...picker.options].some((o) => o.value === id))
      picker.add(new Option(id + ' (configured)', id))
    picker.value = isFree(id) ? id : ''
    form.freeSwitch.disabled = !isFree(form.model.value.trim())
  }
  picker.onchange = () => {
    if (picker.value) form.model.value = picker.value
    else form.model.focus()
    sync()
  }
  form.model.oninput = sync
  refresh.onclick = async () => {
    refresh.disabled = true
    status.textContent = 'Loading OpenRouter models…'
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw Error()
      const ids = freeModels((await res.json()).data)
      picker.length = 2
      for (const id of ids) picker.add(new Option(id, id))
      status.textContent = ids.length + ' free models found. Choose one above.'
      sync()
    } catch {
      status.textContent = 'Could not refresh. Try again or choose Auto free.'
    } finally {
      refresh.disabled = false
    }
  }
  return sync
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, ms)
    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
}

// One cooldown table per tab, shared by analysis and inquiry.
export function limits(now = Date.now, wait = sleep) {
  const cooldown = new Map()
  let account = 0,
    spacing = 0,
    slowUntil = 0
  return {
    async limited(res, id, step, rotate) {
      let error
      try {
        error = (await res.json()).error
      } catch {}
      const message = error?.message || ''
      const get = (name) => res.headers?.get?.(name) ?? error?.metadata?.headers?.[name]
      const retry = get('Retry-After')
      const reset = Number(get('X-RateLimit-Reset'))
      const time = now()
      const after = retry ? (Number.isFinite(+retry) ? time + 1000 * Number(retry) : Date.parse(retry)) : 0

      const shared =
        get('X-RateLimit-Remaining') === '0' ||
        /daily|per.day|per.minute|account|credits|free-models-per/i.test(message)
      const upstream = /upstream|provider|model is (temporarily )?rate/i.test(message)
      const daily = /daily|per.day/i.test(message)
      const midnight = (Math.floor(time / 86400000) + 1) * 86400000
      const until = Math.max(
        time + 1000,
        after || 0,
        daily && !reset && !after ? midnight : 0,
        reset ? (reset < 1e12 ? reset * 1000 : reset) : 0,
        after ? 0 : time + 5000 * 2 ** step,
      )
      if (shared || !upstream) account = Math.max(account, until)
      if (!shared)
        cooldown.set(
          id,
          Math.max(
            cooldown.get(id) || 0,
            until + (!upstream && rotate && isFree(id) && id !== autoFree ? 30000 : 0),
          ),
        )
      slowUntil = Math.max(slowUntil, until + 60000)
      return until
    },
    async pick(id, rotate, signal, notice) {
      while (true) {
        signal?.throwIfAborted()
        const time = now()
        const choices = [id]
        if (rotate && isFree(id) && id !== autoFree) choices.push(autoFree)
        const chosen = choices.sort(
          (a, b) => Math.max(time, cooldown.get(a) || 0) - Math.max(time, cooldown.get(b) || 0),
        )[0]
        const until = Math.max(account, spacing, cooldown.get(chosen) || 0)
        if (until <= time) {
          if (time < slowUntil) spacing = time + 3100
          notice?.(chosen === id ? '' : 'Rate limited · Switching to ' + chosen)
          return chosen
        }
        if (until - time > 120000)
          throw Error('Rate limited. Retry after ' + new Date(until).toLocaleString())
        notice?.('Rate limited · ' + chosen + ' · retry in ' + Math.ceil((until - time) / 1000) + 's')
        await wait(Math.min(1000, until - time), signal)
      }
    },
  }
}
