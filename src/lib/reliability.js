
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

function splitClauses(originalText) {
  const text = String(originalText ?? '');
  if (!text.trim()) return [];

  const parts = text.split(/(?<=[.!?\n;])\s+|\s+(?=(?:but|however|although|yet|though)\b)/i);
  const clauses = [];
  let from = 0;

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const index = text.indexOf(trimmed, from);
    const quote = index >= 0 ? text.slice(index, index + trimmed.length) : trimmed;

    if (index >= 0) from = index + trimmed.length;

    clauses.push({
      text: trimmed,
      lower: trimmed.toLocaleLowerCase(),
      quote,
    });
  }

  return clauses;
}

function makeContradiction({
  id,
  topic,
  title,
  severity = 'high',
  a,
  b,
  additionalStatements = [],
  explanation,
  question,
}) {
  return {
    id,
    topic,
    title,
    severity,
    statementA: { text: a.text, quote: a.quote },
    statementB: { text: b.text, quote: b.quote },
    additionalStatements: additionalStatements.map((item) => ({
      text: item.text,
      quote: item.quote,
    })),
    explanation,
    question,
  };
}


function detectDeadlineConflict(clauses) {
  const durationRe = /\b(?:in|within|after|by|ideally in|ideally within)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(days?|weeks?|months?)\b/i;

  const deadlineRe = /\b(launch|live|ready|finish|complete|deliver|deadline|website|ideally|must|should|target)\b/i;

  const durations = clauses
    .filter((c) => deadlineRe.test(c.lower) && durationRe.test(c.lower))
    .map((clause) => ({ clause, match: clause.text.match(durationRe) }));

  if (durations.length >= 2) {
    const first = durations[0];

    const different = durations.find((item) =>
      item.clause !== first.clause &&
      (
        item.match[1].toLowerCase() !== first.match[1].toLowerCase() ||
        item.match[2].toLowerCase() !== first.match[2].toLowerCase()
      )
    );

    if (different) {
      return makeContradiction({
        id: 'contradiction-deadline',
        topic: 'deadline',
        title: 'Conflicting launch timeline',
        a: first.clause,
        b: different.clause,
        additionalStatements: durations
          .filter((x) => x !== first && x !== different)
          .map((x) => x.clause),
        explanation: `Different launch durations are specified (${first.match[0]} vs ${different.match[0]}).`,
        question: `What is the firm launch timeline: ${durations.map((x) => x.match[0]).join(', ')}?`,
      });
    }
  }

  const urgent = clauses.find((c) =>
    /\b(asap|urgent|urgently|immediately|right away|this week|within\s+\d+\s+days?)\b/.test(c.lower)
  );

  const relaxed = clauses.find((c) =>
    /\b(no rush|not urgent|no hurry|take your time|whenever|flexible timeline|next year)\b/.test(c.lower)
  );

  if (urgent && relaxed) {
    return makeContradiction({
      id: 'contradiction-deadline',
      topic: 'deadline',
      title: 'Conflicting launch timeline',
      a: urgent,
      b: relaxed,
      explanation: 'One statement asks for an urgent launch while another says the timeline is flexible.',
      question: 'Is the launch urgent or flexible?',
    });
  }

  return null;
}

function parseAmount(raw) {
  const numeric = Number(String(raw).replace(/[^0-9.]/g, ''));
  return Number.isFinite(numeric) ? numeric : null;
}

function detectBudgetConflict(clauses) {
  const context = /\b(budget|spend|cost|price|pricing|quote|invest|max(?:imum)?|under|around|increase)\b/i;
  const money = /(?:[$£€₹]\s*\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:usd|eur|gbp|inr|dollars?)\b)/ig;

  const amounts = [];

  for (const clause of clauses) {
    if (!context.test(clause.lower)) continue;

    for (const match of clause.text.matchAll(money)) {
      const value = parseAmount(match[0]);

      if (value !== null && !amounts.some((x) => x.value === value)) {
        amounts.push({
          clause,
          value,
          raw: match[0],
        });
      }
    }
  }

  if (amounts.length >= 2) {
    const [first, second, ...rest] = amounts;

    return makeContradiction({
      id: 'contradiction-budget',
      topic: 'budget',
      title: 'Conflicting budget figures',
      a: first.clause,
      b: second.clause,
      additionalStatements: rest.map((x) => ({
        text: x.clause.text,
        quote: x.clause.quote,
      })),
question: `What is the approved budget and hard maximum? The brief mentions ${amounts.map((x) => x.raw.replace(/[,;]\s*$/, '')).join(' and ')}.`,    });
  }

  const low = clauses.find((c) =>
    /\b(no budget|zero budget|tight budget|minimal budget|as cheap as possible)\b/.test(c.lower)
  );

  const high = clauses.find((c) =>
    /\b(unlimited budget|money is no object|premium budget|high-end budget)\b/.test(c.lower)
  );

  if (low && high) {
    return makeContradiction({
      id: 'contradiction-budget',
      topic: 'budget',
      title: 'Conflicting budget expectations',
      a: low,
      b: high,
      explanation: 'The request describes both a tightly constrained and an open budget.',
      question: 'What approximate budget range should we plan around?',
    });
  }

  return null;
}

function detectFeatureConflict(clauses) {
  const positive = clauses.find((c) =>
    /\b(online ordering|order cakes? online|order online|cake ordering|ecommerce|e-commerce|checkout|shopping cart|buy online)\b/.test(c.lower)
    && !/\b(no|not|don't|do not|without)\b.{0,30}\b(online ordering|ordering|e-?commerce|checkout|cart)\b/.test(c.lower)
  );

  const negative = clauses.find((c) =>
    /\b(no online ordering|do not want online ordering|don't want online ordering|do not want (?:any )?online ordering|only (?:be able to )?enquir(?:e|ies)|enquir(?:e|ies) through (?:a )?contact form|contact form only|no e-?commerce|no checkout|no cart)\b/.test(c.lower)
  );

  if (positive && negative) {
    return makeContradiction({
      id: 'contradiction-feature-online-ordering',
      topic: 'features',
      title: 'Conflicting requirement for online ordering',
      severity: 'high',
      a: positive,
      b: negative,
      explanation: 'One statement requests online cake ordering while another limits the site to enquiries through a contact form.',
      question: 'Should customers place cake orders online, or should they only submit enquiries through a contact form?',
    });
  }

  const featurePairs = [
    {
      name: 'user accounts / login',
      pos: /\b(user accounts?|customer login|member login|sign up|registration)\b/,
      neg: /\b(no (?:user )?accounts?|no login|without login|no registration)\b/,
      severity: 'medium',
      question: 'Do customers need login accounts, or should the site work without accounts?',
    },
    {
      name: 'booking / reservations',
      pos: /\b(online booking|book online|appointment booking|table reservations?)\b/,
      neg: /\b(no (?:online )?booking|no reservations?|don't need booking)\b/,
      severity: 'medium',
      question: 'Should the site support online booking/reservations or not?',
    },
  ];

  for (const pair of featurePairs) {
    const a = clauses.find((c) => pair.pos.test(c.lower));
    const b = clauses.find((c) => pair.neg.test(c.lower));

    if (a && b) {
      return makeContradiction({
        id: `contradiction-feature-${pair.name.replace(/[^a-z]+/g, '-')}`,
        topic: 'features',
        title: `Conflicting requirement for ${pair.name}`,
        severity: pair.severity,
        a,
        b,
        explanation: `One statement requests ${pair.name} while another rules it out.`,
        question: pair.question,
      });
    }
  }

  return null;
}

function detectPhotoTimingConflict(clauses) {
  const later = clauses.find((c) =>
    /\b(photos?|images?|pictures?|product shots?)\b/.test(c.lower)
    && /\b(later|afterwards|once|will provide|will send)\b/.test(c.lower)
  );

  const before = clauses.find((c) =>
    /\b(photos?|images?|pictures?|product shots?)\b/.test(c.lower)
    && /\b(before development|before we start|before starting|before the build|at the start|from day one)\b/.test(c.lower)
  );

  if (later && before) {
    return makeContradiction({
      id: 'contradiction-photo-timing',
      topic: 'content',
      title: 'Conflicting photo availability',
      severity: 'medium',
      a: later,
      b: before,
      explanation: 'One statement says the photos will arrive later, while another requires final photos before development begins.',
      question: 'Will the final product photos be available before development starts, or will they be supplied later?',
    });
  }

  return null;
}

function detectPaymentConflict(clauses) {
  const online = clauses.find((c) =>
    /\b(accept (?:card|online|stripe|paypal) payments?|pay online|credit card payments?|stripe|paypal)\b/.test(c.lower)
  );

  const offline = clauses.find((c) =>
    /\b(cash only|no online payments?|pay in[- ]store only|offline payments? only|bank transfer only)\b/.test(c.lower)
  );

  if (online && offline) {
    return makeContradiction({
      id: 'contradiction-payments',
      topic: 'payments',
      title: 'Conflicting payment method requirements',
      severity: 'medium',
      a: online,
      b: offline,
      explanation: 'One statement asks for online payments while another restricts payments to an offline or exclusive method.',
      question: 'Which payment methods should be supported at launch?',
    });
  }

  return null;
}

function detectPagesConflict(clauses) {
  const single = clauses.find((c) =>
    /\b(single[- ]page|one[- ]page|1[- ]page|just one landing page)\b/.test(c.lower)
  );

  const multi = clauses.find((c) =>
    /\b(multi[- ]page|multiple pages|several pages|[3-9]\s+(?:separate\s+)?pages|separate\s+.+\s+pages)\b/.test(c.lower)
  );

  if (single && multi) {
    return makeContradiction({
      id: 'contradiction-pages',
      topic: 'pages',
      title: 'Conflicting site structure',
      severity: 'medium',
      a: single,
      b: multi,
      explanation: 'The request asks for both a single-page layout and multiple separate pages.',
      question: 'Should the site be a single page or multiple separate pages?',
    });
  }

  return null;
}

function detectContentConflict(clauses) {
  const client = clauses.find((c) =>
    /\b(i|we) (?:will )?(?:provide|send|supply) (?:all )?(?:the )?(?:text|copy|photos|images|content)\b/.test(c.lower)
  );

  const developer = clauses.find((c) =>
    /\b(you (?:write|create|provide|supply)|developer (?:will )?(?:provide|source)) (?:all )?(?:the )?(?:copy|text|photos|images|content)\b/.test(c.lower)
  );

  if (client && developer) {
    return makeContradiction({
      id: 'contradiction-content',
      topic: 'content',
      title: 'Conflicting content responsibilities',
      severity: 'low',
      a: client,
      b: developer,
      explanation: 'The request assigns content/assets to both the client and developer.',
      question: 'Who is responsible for providing the website copy and photos?',
    });
  }

  return null;
}

export function detectContradictions(originalText) {
  const clauses = splitClauses(originalText);

  if (clauses.length < 2) return [];

  return [
    detectDeadlineConflict(clauses),
    detectBudgetConflict(clauses),
    detectFeatureConflict(clauses),
    detectPaymentConflict(clauses),
    detectPagesConflict(clauses),
    detectPhotoTimingConflict(clauses),
    detectContentConflict(clauses),
  ].filter(Boolean);
}

function matchesContradiction(itemText, itemQuote, contradictions) {
  if (!itemQuote) return false;

  const normalize = (value) =>
    String(value || '')
      .toLocaleLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  const quote = normalize(itemQuote);

  return contradictions.some((c) => {
    const quotes = [
      c.statementA?.quote,
      c.statementB?.quote,
      ...(c.additionalStatements || []).map((x) => x.quote),
    ].filter(Boolean).map(normalize);

    return quotes.some(
      (sourceQuote) =>
        sourceQuote === quote ||
        sourceQuote.includes(quote) ||
        quote.includes(sourceQuote)
    );
  });
}


export function evaluateReliability({ confirmed, unclear, inferred, contradictions }) {
  const list = Array.isArray(contradictions) ? contradictions : [];

  const evaluatedConfirmed = [];
  const evaluatedUnclear = (unclear || []).map((item) => ({
    ...item,
    reliability: matchesContradiction(item.text, item.quote, list)
      ? 'conflicted'
      : 'unverified',
  }));

  (confirmed || []).forEach((item) => {
    const isConflicted = matchesContradiction(item.text, item.quote, list);

    if (isConflicted) {
      evaluatedUnclear.push({
        ...item,
        reason: item.reason || 'This requirement conflicts with another statement in the original request.',
        question: item.question || 'Could you clarify which version of this requirement is correct?',
        priority: item.priority || 'build',
        priorityReason: item.priorityReason || 'This conflict needs resolution before the requirement can be treated as confirmed.',
        reliability: 'conflicted',
      });
    } else {
      evaluatedConfirmed.push({
        ...item,
        reliability: item.sourceVerified ? 'verified' : 'unverified',
      });
    }
  });

  const evaluatedInferred = (inferred || []).map((item) => ({
    ...item,
    reliability: 'inferred',
  }));

  const reliabilitySummary = {
    verified: evaluatedConfirmed.filter((i) => i.reliability === 'verified').length,
    inferred: evaluatedInferred.length,
    unverified:
      evaluatedConfirmed.filter((i) => i.reliability === 'unverified').length +
      evaluatedUnclear.filter((i) => i.reliability === 'unverified').length,
    conflicted: evaluatedUnclear.filter((i) => i.reliability === 'conflicted').length,
  };

  return {
    confirmed: evaluatedConfirmed,
    unclear: evaluatedUnclear,
    inferred: evaluatedInferred,
    reliabilitySummary,
  };
}

