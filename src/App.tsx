import { useMemo, useState } from 'react';
import {
  AlertCircle, ArrowDownRight, ArrowRight, Check, CheckCheck, CheckCircle2,
  ChevronDown, CircleHelp, ClipboardCheck, Copy, FileCheck2, FileText,
  Flag, LoaderCircle, LockKeyhole, MessageCircleQuestion, RefreshCw,
  ShieldCheck, Sparkles, WandSparkles, X, Zap,
} from 'lucide-react';

type Priority = 'estimate' | 'build' | 'later';
type Requirement = { id: string; text: string; quote: string; sourceVerified: boolean; reason?: string; question?: string };
type MissingItem = { id: string; field: string; whyItMatters: string; question: string; priority: Priority };
type VagueTerm = { id: string; term: string; quote: string; why: string; question: string; sourceVerified: boolean };
type Question = { id: string; question: string; priority: Priority; reason: string };
type Brief = Record<string, string>;
type Analysis = {
  summary: string; confirmed: Requirement[]; unclear: Requirement[]; missing: MissingItem[];
  vagueTerms: VagueTerm[]; brief: Brief; deliverables: string[]; clientQuestions: Question[]; evidenceNote: string;
};

const SAMPLE = 'I need a modern website for my bakery. Please make it look premium and launch ASAP. Add a menu and contact page. I will send you some pictures later.';
const BRIEF_FIELDS: { key: string; label: string; hint: string }[] = [
  { key: 'projectOverview', label: 'Project overview', hint: 'What is being created?' },
  { key: 'purpose', label: 'Project purpose', hint: 'The intended outcome or business goal' },
  { key: 'pages', label: 'Pages / structure', hint: 'Required pages or sections' },
  { key: 'features', label: 'Features and functionality', hint: 'What the product must do' },
  { key: 'contentResponsibilities', label: 'Content and materials', hint: 'Who supplies text, images and assets?' },
  { key: 'deadline', label: 'Deadline', hint: 'Target date or timing' },
  { key: 'budget', label: 'Budget', hint: 'Budget or pricing constraints' },
  { key: 'constraints', label: 'Constraints', hint: 'Technical or other limitations' },
  { key: 'acceptanceCriteria', label: 'Definition of done', hint: 'How completion will be judged' },
  { key: 'deliverables', label: 'Deliverables', hint: 'What will be handed over?' },
];

const priorityLabel: Record<Priority, string> = { estimate: 'Blocks estimate', build: 'Blocks build', later: 'Can wait' };

function App() {
  const [request, setRequest] = useState('');
  const [original, setOriginal] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [activeTab, setActiveTab] = useState('requirements');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState('');
  const [showOriginal, setShowOriginal] = useState(true);

  const verifiedCount = analysis?.confirmed.length ?? 0;
  const completedCount = useMemo(() => Object.values(checked).filter(Boolean).length, [checked]);

  async function analyse() {
    setError('');
    setCopied('');
    if (!request.trim()) { setError('Paste a client request to get started.'); return; }
    if (request.trim().length > 10000) { setError('Please keep the request under 10,000 characters.'); return; }
    setLoading(true);
    setAnalysis(null);
    setOriginal(request.trim());
    setChecked({});
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: request.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || `Analysis failed (${response.status}). Please retry.`);
      setAnalysis(payload as Analysis);
      setActiveTab('requirements');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  function updateBrief(key: string, value: string) {
    setAnalysis((current) => current ? { ...current, brief: { ...current.brief, [key]: value } } : current);
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(''), 2200);
    } catch {
      setError('Clipboard access was blocked. Select and copy the text manually.');
    }
  }

  const questionsByPriority = (priority: Priority) => (analysis?.clientQuestions ?? []).filter((q) => q.priority === priority);
  const briefText = analysis ? BRIEF_FIELDS.map((field) => `${field.label}\n${analysis.brief[field.key] || 'To be confirmed'}`).join('\n\n') : '';
  const questionsText = analysis ? analysis.clientQuestions.map((item) => `[${priorityLabel[item.priority]}] ${item.question}\n${item.reason}`).join('\n\n') : '';
  const fullReceiptText = analysis ? [
    'BRIEFREADY — THE SCOPE RECEIPT', `Original request: ${original}`, '', 'CONFIRMED',
    ...analysis.confirmed.map((x) => `- ${x.text} [Source: "${x.quote}"]`), '', 'UNCLEAR',
    ...analysis.unclear.map((x) => `- ${x.text} [Source: "${x.quote}"] ${x.reason}`), '', 'MISSING',
    ...analysis.missing.map((x) => `- ${x.field} (${priorityLabel[x.priority]}): ${x.question}`), '', briefText, '', 'CLIENT QUESTIONS', questionsText,
  ].join('\n') : '';

  function reset() {
    setAnalysis(null); setOriginal(''); setError(''); setCopied(''); setChecked({}); setRequest(''); setActiveTab('requirements');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="BriefReady home">
          <span className="brand-mark"><FileCheck2 size={19} strokeWidth={2.4}/></span>
          <span>briefready<span className="brand-period">.</span></span>
          <span className="brand-divider" />
          <span className="brand-sub">THE SCOPE RECEIPT</span>
        </a>
        <div className="top-actions">
          <span className="privacy-pill"><LockKeyhole size={13}/> No account needed</span>
          <a className="how-link" href="#how-it-works">How it works <ArrowDownRight size={14}/></a>
        </div>
      </header>

      <main id="top" className="main-wrap">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot"/> CLARITY BEFORE COMMITMENT</div>
            <h1>Make the scope<br/> <span>mean something.</span></h1>
            <p className="hero-lede">Turn a vague client message into a brief you can actually build from. Know what's confirmed, what's unclear and what still needs an answer.</p>
            <div className="hero-proof"><span><ShieldCheck size={16}/> Evidence-backed requirements</span><span><Zap size={16}/> Ready-to-send questions</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
            <div className="art-card art-message"><div className="art-label">CLIENT MESSAGE <span>09:41</span></div><div className="art-message-text">“Need a <em>modern</em> website ASAP...”</div><div className="art-dots"><i/><i/><i/></div></div>
            <div className="art-arrow"><ArrowRight size={18}/></div>
            <div className="art-card art-receipt"><div className="receipt-top"><span className="receipt-check"><Check size={13}/></span><span>SCOPE RECEIPT</span><span className="receipt-tag">DRAFT</span></div><div className="receipt-line"><b>Confirmed</b><span>02</span></div><div className="receipt-line"><b>Unclear</b><span>02</span></div><div className="receipt-line"><b>Missing</b><span>04</span></div><div className="receipt-foot">NO ASSUMPTIONS. JUST EVIDENCE.</div></div>
          </div>
        </section>

        <section className="workspace" aria-label="Project request analyser">
          <div className="section-heading">
            <div><div className="section-kicker">01 / START WITH THE SOURCE</div><h2>What's the client asking for?</h2></div>
            <span className="step-count"><span>01</span> INPUT <i/> <span>02</span> REVIEW <i/> <span>03</span> REFINE</span>
          </div>
          <div className="input-card">
            <div className="input-card-head">
              <label htmlFor="request-input"><span className="input-label-icon"><FileText size={16}/></span> ORIGINAL CLIENT REQUEST</label>
              <button className="text-button" onClick={() => { setRequest(SAMPLE); setError(''); }} type="button">Try a sample <ArrowRight size={14}/></button>
            </div>
            <textarea id="request-input" value={request} onChange={(e) => setRequest(e.target.value)} maxLength={10000} placeholder={'Paste the client\'s WhatsApp message, email or project request here...\n\nExample: “I need a modern website for my business. Make it look premium and launch ASAP...”'} rows={5} />
            <div className="input-footer"><span>{request.length.toLocaleString()} / 10,000 characters</span><span className="input-hint"><LockKeyhole size={12}/> Avoid confidential client information</span></div>
            {error && <div className="error-banner"><AlertCircle size={16}/>{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={14}/></button></div>}
            <div className="input-actions">
              <button className="analyse-button" onClick={analyse} disabled={loading || !request.trim()}>
                {loading ? <><LoaderCircle className="spin" size={17}/> Reviewing request...</> : <><WandSparkles size={17}/> Analyse my request <ArrowRight size={16}/></>}
              </button>
              <span className="input-note">AI-assisted analysis · You stay in control</span>
            </div>
          </div>
        </section>

        {loading && <div className="loading-panel"><div className="loading-icon"><Sparkles size={22}/></div><div><b>Reading between the lines.</b><p>Separating stated requirements from assumptions and open decisions.</p></div><div className="loading-bar"><span/></div></div>}

        {analysis && !loading && (
          <section className="results-section" aria-live="polite">
            <div className="results-title-row">
              <div><div className="section-kicker">02 / YOUR SCOPE RECEIPT</div><h2>The first draft is ready<span className="lime-period">.</span></h2><p className="results-summary">{analysis.summary}</p></div>
              <button className="outline-button" onClick={reset}><RefreshCw size={14}/> Start over</button>
            </div>

            <div className="metric-row">
              <div className="metric metric-confirmed"><span>CONFIRMED</span><b>{analysis.confirmed.length.toString().padStart(2, '0')}</b><small>with source quotes</small></div>
              <div className="metric metric-unclear"><span>UNCLEAR</span><b>{analysis.unclear.length.toString().padStart(2, '0')}</b><small>needs interpretation</small></div>
              <div className="metric metric-missing"><span>MISSING</span><b>{analysis.missing.length.toString().padStart(2, '0')}</b><small>decision not provided</small></div>
              <div className="metric metric-verified"><span>QUOTE-LOCK</span><b>{verifiedCount.toString().padStart(2, '0')}</b><small>confirmed quotes verified</small></div>
            </div>

            <div className="result-layout">
              <aside className="source-card">
                <button className="source-toggle" onClick={() => setShowOriginal(!showOriginal)}><span><FileText size={15}/> SOURCE MESSAGE</span><ChevronDown className={showOriginal ? '' : 'rotate'} size={16}/></button>
                {showOriginal && <><div className="source-chip"><span className="source-dot"/> ORIGINAL TEXT · READ ONLY</div><p className="source-text">{original}</p><div className="source-foot"><LockKeyhole size={12}/> Original wording is preserved</div></>}
              </aside>

              <div className="result-main">
                <div className="tabs" role="tablist" aria-label="Analysis sections">
                  <button className={activeTab === 'requirements' ? 'active' : ''} onClick={() => setActiveTab('requirements')} role="tab">Requirements <span>{analysis.confirmed.length + analysis.unclear.length + analysis.missing.length}</span></button>
                  <button className={activeTab === 'brief' ? 'active' : ''} onClick={() => setActiveTab('brief')} role="tab">Project brief</button>
                  <button className={activeTab === 'questions' ? 'active' : ''} onClick={() => setActiveTab('questions')} role="tab">Client questions <span>{analysis.clientQuestions.length}</span></button>
                </div>

                {activeTab === 'requirements' && <div className="tab-content">
                  <div className="list-section">
                    <div className="list-heading"><span className="status-icon status-green"><CheckCircle2 size={16}/></span><div><h3>Confirmed</h3><p>Explicitly stated in the original request</p></div><b>{analysis.confirmed.length}</b></div>
                    {analysis.confirmed.length === 0 ? <EmptyState text="No requirements could be confidently confirmed from this message."/> : analysis.confirmed.map((item) => <div className="requirement-item" key={item.id}><div className="requirement-body"><b>{item.text}</b><div className="quote-box"><span>“{item.quote}”</span><em><Check size={12}/> Evidence found</em></div></div></div>)}
                  </div>
                  <div className="list-section">
                    <div className="list-heading"><span className="status-icon status-amber"><CircleHelp size={16}/></span><div><h3>Unclear</h3><p>Something was mentioned, but its meaning is open</p></div><b>{analysis.unclear.length}</b></div>
                    {analysis.unclear.length === 0 ? <EmptyState text="No ambiguous requirements were identified."/> : analysis.unclear.map((item) => <div className="requirement-item" key={item.id}><div className="requirement-body"><b>{item.text}</b>{item.quote && <div className="quote-box"><span>“{item.quote}”</span>{item.sourceVerified ? <em><Check size={12}/> Evidence found</em> : <em className="evidence-warning"><AlertCircle size={12}/> Quote not verified</em>}</div>}<p className="item-explainer">{item.reason}</p><div className="suggested-question"><MessageCircleQuestion size={14}/><span>{item.question}</span></div></div></div>)}
                  </div>
                  <div className="list-section">
                    <div className="list-heading"><span className="status-icon status-red"><Flag size={15}/></span><div><h3>Missing</h3><p>Important decisions not present in the request</p></div><b>{analysis.missing.length}</b></div>
                    {analysis.missing.length === 0 ? <EmptyState text="No additional missing decisions were identified."/> : <div className="missing-grid">{analysis.missing.map((item) => <div className="missing-item" key={item.id}><div className="missing-head"><b>{item.field}</b><PriorityPill priority={item.priority}/></div><p>{item.whyItMatters}</p><div className="suggested-question"><MessageCircleQuestion size={14}/><span>{item.question}</span></div></div>)}</div>}
                  </div>
                  <div className="list-section">
                    <div className="list-heading"><span className="status-icon status-purple"><WandSparkles size={15}/></span><div><h3>Vague wording</h3><p>Terms that could mean different things</p></div><b>{analysis.vagueTerms.length}</b></div>
                    {analysis.vagueTerms.length === 0 ? <EmptyState text="No contextually vague terms were flagged."/> : analysis.vagueTerms.map((item) => <div className="vague-item" key={item.id}><div><b className="vague-word">{item.term}</b><span className="vague-quote">“{item.quote}”</span></div><p>{item.why}</p><div className="suggested-question"><MessageCircleQuestion size={14}/><span>{item.question}</span></div></div>)}
                  </div>
                  <div className="quote-note"><ShieldCheck size={16}/><p>{analysis.evidenceNote}</p></div>
                </div>}

                {activeTab === 'brief' && <div className="tab-content">
                  <div className="editable-intro"><div><span className="draft-label">EDITABLE DRAFT</span><h3>Project brief</h3><p>Change any field before sharing it with your client.</p></div><button className="small-copy" onClick={() => copyText(briefText, 'brief')}><Copy size={14}/>{copied === 'brief' ? 'Copied!' : 'Copy brief'}</button></div>
                  <div className="brief-fields">{BRIEF_FIELDS.map((field) => <label className="brief-field" key={field.key}><span>{field.label}</span><textarea rows={field.key === 'projectOverview' || field.key === 'features' ? 3 : 2} value={analysis.brief[field.key] || 'To be confirmed'} onChange={(e) => updateBrief(field.key, e.target.value)} aria-label={field.label}/><small>{field.hint}</small></label>)}</div>
                  <div className="deliverables-panel"><div className="deliverables-heading"><div><span className="draft-label">ACTION CHECKLIST</span><h3>Deliverables</h3></div><span className="check-progress">{completedCount}/{analysis.deliverables.length} complete</span></div>{analysis.deliverables.length === 0 ? <EmptyState text="No deliverables were explicitly identified. Add them after clarifying the scope."/> : analysis.deliverables.map((item, index) => <label className={`check-item ${checked[index] ? 'is-checked' : ''}`} key={`${index}-${item}`}><input type="checkbox" checked={Boolean(checked[index])} onChange={(e) => setChecked((state) => ({ ...state, [index]: e.target.checked }))}/><span className="custom-check"><Check size={12}/></span><span>{item}</span></label>)}</div>
                </div>}

                {activeTab === 'questions' && <div className="tab-content">
                  <div className="editable-intro"><div><span className="draft-label">CLIENT-READY FOLLOW-UP</span><h3>Questions to resolve</h3><p>Prioritised so the important decisions come first.</p></div><button className="small-copy" onClick={() => copyText(questionsText, 'questions')}><Copy size={14}/>{copied === 'questions' ? 'Copied!' : 'Copy questions'}</button></div>
                  {(['estimate', 'build', 'later'] as Priority[]).map((priority) => <div className="question-group" key={priority}><div className="question-group-head"><PriorityPill priority={priority}/><span>{priorityLabel[priority]}</span></div>{questionsByPriority(priority).length === 0 ? <p className="no-questions">No questions in this group.</p> : questionsByPriority(priority).map((item, index) => <div className="question-card" key={item.id}><span className="question-number">{String(index + 1).padStart(2, '0')}</span><div><b>{item.question}</b><p>{item.reason}</p></div></div>)}</div>)}
                </div>}
              </div>
            </div>

            <div className="final-actions"><div><div className="final-check"><CheckCheck size={17}/></div><div><b>Your scope receipt is ready to review.</b><p>Edit the draft, then copy what you need to send back.</p></div></div><div className="final-buttons"><button className="outline-button" onClick={() => copyText(questionsText, 'questions')}><Copy size={14}/>{copied === 'questions' ? 'Copied' : 'Copy questions'}</button><button className="dark-button" onClick={() => copyText(fullReceiptText, 'receipt')}><ClipboardCheck size={15}/>{copied === 'receipt' ? 'Copied' : 'Copy full receipt'}</button></div></div>
          </section>
        )}

        <section className="how-section" id="how-it-works">
          <div className="how-heading"><div className="section-kicker">A BETTER WAY TO START</div><h2>From a vague ask to a<br/><span>shared understanding.</span></h2></div>
          <div className="how-steps">
            <div className="how-step"><span className="how-num">01</span><div className="how-icon"><FileText size={19}/></div><h3>Paste the request</h3><p>Start with the message your client actually sent. No template to fill in.</p></div>
            <div className="how-step"><span className="how-num">02</span><div className="how-icon"><WandSparkles size={19}/></div><h3>Separate the facts</h3><p>AI sorts the details. Quote-Lock checks that source evidence exists.</p></div>
            <div className="how-step"><span className="how-num">03</span><div className="how-icon"><ClipboardCheck size={19}/></div><h3>Close the gaps</h3><p>Edit your brief and send focused questions before the work begins.</p></div>
          </div>
        </section>

        <section className="principle-bar"><div className="principle-mark">“</div><div><p>Never turn an assumption into an agreement.</p><span>BriefReady · The Scope Receipt</span></div><div className="principle-seal"><ShieldCheck size={22}/></div></section>
      </main>

      <footer className="footer"><span>© 2026 BRIEFREADY</span><span className="footer-center">Clarity before commitment.</span><span className="footer-privacy"><LockKeyhole size={12}/> No persistent brief storage</span></footer>
      <div className="privacy-disclaimer">Your request is sent to Google's Gemini API for analysis. BriefReady does not maintain a persistent project-message database. Avoid submitting confidential or sensitive client information.</div>
    </div>
  );
}

function PriorityPill({ priority }: { priority: Priority }) {
  return <span className={`priority-pill priority-${priority}`}>{priority === 'estimate' ? 'Estimate' : priority === 'build' ? 'Build' : 'Can wait'}</span>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><span><CheckCircle2 size={15}/></span>{text}</div>;
}

export default App;
