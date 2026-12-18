export function seminar(model = '', styles = {}, proctored = false) {
  return { proctored, styles, model, turns: [], history: [], exchanges: [], started: Date.now() }
}

export function note(session, speaker, text) {
  session.turns.push({ speaker, text, ms: Date.now() - session.started })
}

export function snapshot(session) {
  const { model, turns, exchanges, path, started, previewed } = session
  return { model, turns, exchanges, path, elapsed: Date.now() - started, previewed: !!previewed }
}

// A blind retry repeats the same failure. Name the rejection so the next
// attempt is a different attempt, not the same one rolled again.
export function rejectionGuidance(message) {
  const known = {
    'Verdict mismatch':
      'the judge ruled the opposite truth value; make the claim truth unmistakable from the principle alone',
    'Insufficient evidence or duplicate':
      'the judge could not settle it from the passage, or it repeated an earlier claim; pick a concrete situation the passage decides directly, unlike any previous claim',
    'Unclear or repeated claim':
      'the claim was unclear or repeated an earlier one; write a plainly different, concrete claim',
    'Copied the source':
      'the claim reused the passage wording; apply the principle in new words and a new place',
    'No shared topic with the source':
      'the claim drifted off topic; use the principle key terms in the claim itself',
    'Invalid setting': 'the setting label was invalid; use a short original context and claim',
    'Malformed model output': 'the reply was malformed; return only the requested JSON fields',
    'Missing model output': 'the reply came back empty; answer directly with only the JSON',
    'Invalid JSON response': 'the reply was not valid JSON; return only the JSON object, nothing around it',
    'Model ran out of output budget':
      'the reply ran out of room before answering; keep deliberation brief and answer directly with only the JSON',
    'Untraceable principle':
      'the quote was not found in the passage; copy the quote character for character from the passage',
  }
  if (known[message]) return known[message]
  const prefix = Object.keys(known).find((k) => message.startsWith(k + ' — '))
  return prefix ? known[prefix] + '. Exactly: ' + message.slice(prefix.length + 3) : message
}
