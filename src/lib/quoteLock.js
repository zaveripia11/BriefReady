/** Normalize cosmetic differences while preserving exact word order for evidence matching. */
export function normalizeEvidenceText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[“”„]/g, '"')
    .replace(/[‘’‚]/g, "'")
    .replace(/\s+/gu, ' ')
    .trim()
    .toLocaleLowerCase();
}

function isWordCharacter(char) {
  return Boolean(char && /[\p{L}\p{N}_]/u.test(char));
}

/**
 * Exact substring verification after Unicode/whitespace/case normalization.
 * Word boundaries prevent short evidence such as "site" matching "website".
 */
export function verifyQuote(originalText, quote) {
  const source = normalizeEvidenceText(originalText);
  const evidence = normalizeEvidenceText(quote);
  if (!source || !evidence) return false;

  let fromIndex = 0;
  while (fromIndex <= source.length - evidence.length) {
    const index = source.indexOf(evidence, fromIndex);
    if (index === -1) return false;

    const before = index > 0 ? source[index - 1] : '';
    const afterIndex = index + evidence.length;
    const after = afterIndex < source.length ? source[afterIndex] : '';
    const startsWithWord = isWordCharacter(evidence[0]);
    const endsWithWord = isWordCharacter(evidence[evidence.length - 1]);
    const leftOkay = !startsWithWord || !isWordCharacter(before);
    const rightOkay = !endsWithWord || !isWordCharacter(after);

    if (leftOkay && rightOkay) return true;
    fromIndex = index + 1;
  }
  return false;
}
