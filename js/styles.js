// Style changes expression only. Never send these preferences to the factual judge.
export const presets = {
  ELI5: 'Use familiar words and short sentences. Spell out who does what and explain unfamiliar words in context.',
  Concise: 'Give each step in one clear sentence. Keep the reasoning intact.',
  Narrative: 'Write a vivid miniature story. Let an action reveal the stakes.',
  Technical: 'Use precise domain vocabulary and state relevant assumptions explicitly.',
  Socratic:
    'Frame a tension between two plausible interpretations. Invite the learner to notice which detail resolves it.',
}

const answers = {
  ...presets,
  ELI5: 'Take your time. Aim for 90 to 140 words across the explanation. Use a familiar everyday example, connect each part to this case and gently explain why the tempting mistake seems right. Use short sentences and familiar words.',
  Caveman:
    'Use a playful caveman voice. Tiny sentences. Concrete words. One idea at a time. Show cause, then effect. Example rhythm: "Rock heavy. Feather light. Air slows feather. Take air away. Both land together." Keep all steps accurate. No insults or baby talk.',
}

export function styles(settings) {
  function instruction(side) {
    if (!settings[side + 'Enabled']) return ''
    const choice = settings[side + 'Style']
    return choice === 'Custom'
      ? (settings[side + 'Custom'] || '').trim().slice(0, 240)
      : (side === 'answer' ? answers : presets)[choice] || ''
  }
  return { question: instruction('question'), answer: instruction('answer') }
}

export function matchesStyle(q, style) {
  return (
    (q.styles?.question || '') === (style?.question || '') &&
    (q.styles?.answer || '') === (style?.answer || '')
  )
}

export function bindStyles(container) {
  const refresh = []
  for (const side of ['question', 'answer']) {
    const title = side === 'question' ? 'Question' : 'Answer'
    const group = document.createElement('div')
    group.innerHTML = `<label><input type="checkbox" name="${side}Enabled"> ${title} style</label>
      <div hidden><select name="${side}Style" aria-label="${title} style preset">
      ${[...Object.keys(side === 'answer' ? answers : presets), 'Custom'].map((label) => '<option>' + label + '</option>').join('')}
      </select><div hidden><label>Custom ${side} style
      <textarea maxlength="240" name="${side}Custom" placeholder="Describe the tone and vocabulary"></textarea></label></div></div>`
    const check = group.querySelector('input'),
      preset = group.querySelector('select'),
      custom = group.querySelector('textarea')
    function sync() {
      preset.parentElement.hidden = !check.checked
      const edit = check.checked && preset.value === 'Custom'
      custom.closest('div').hidden = !edit
      custom.required = edit
      custom.setCustomValidity(edit && !custom.value.trim() ? 'Enter a style instruction.' : '')
    }
    refresh.push(sync)
    group.oninput = group.onchange = sync
    container.append(group)
  }
  return () => refresh.forEach((sync) => sync())
}
