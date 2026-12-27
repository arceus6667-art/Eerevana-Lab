import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { Button, Label, Select, Textarea } from '../ui/Primitives.tsx';
import {
  RESEARCH_INTELLIGENCE_MODES,
  type ResearchIntelligenceMode,
  type ResearchIntelligenceResponse,
  type ResearchProject,
} from '../../types/research.ts';

export function ResearchIntelligenceWorkspace({
  projects = [],
  defaultProjectId = null,
}: {
  projects?: Array<Pick<ResearchProject, 'id' | 'title' | 'confidentialityClassification'>>;
  defaultProjectId?: number | null;
}) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [privacyDisclosure, setPrivacyDisclosure] = useState<string>('');

  const [mode, setMode] = useState<ResearchIntelligenceMode>(
    RESEARCH_INTELLIGENCE_MODES[0],
  );
  const [projectId, setProjectId] = useState<string>(
    defaultProjectId ? String(defaultProjectId) : '',
  );
  const [prompt, setPrompt] = useState('');
  const [untrustedDoc, setUntrustedDoc] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResearchIntelligenceResponse | null>(null);

  useEffect(() => {
    let active = true;
    authFetch('/api/research-intelligence/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAiConfigured(Boolean(data.configured));
        setPrivacyDisclosure(data.privacyDisclosure || '');
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedProject = projects.find((p) => String(p.id) === projectId);
  const isConfidentialProject =
    selectedProject?.confidentialityClassification === 'Confidential / Restricted' ||
    selectedProject?.confidentialityClassification === 'Embargoed Pre-Publication';

  const handleLoadTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setError('Excerpt files for Research Intelligence are limited to 512 KB of plain text.');
      return;
    }
    try {
      const text = await file.text();
      setUntrustedDoc(text.slice(0, 16000));
      setError(null);
    } catch {
      setError('Unable to read text excerpt file.');
    }
    e.target.value = '';
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!consentConfirmed) {
      setError(
        'You must confirm the confidentiality & external AI disclosure before submitting.',
      );
      return;
    }
    if (isConfidentialProject) {
      setError(
        `External AI transmission is disabled for "${selectedProject?.confidentialityClassification}" projects.`,
      );
      return;
    }

    setRunning(true);
    try {
      const res = await authFetch('/api/research-intelligence/assist', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          prompt,
          projectId: projectId ? Number(projectId) : null,
          untrustedDocumentText: untrustedDoc.trim() || undefined,
          externalAiConsentConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Research Intelligence could not process your request.');
        return;
      }
      setResult(data as ResearchIntelligenceResponse);
    } catch {
      setError('Network error while contacting Eerevna Research Intelligence.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            Optional AI-Assisted Research Structuring · Strict Source-Validation Charter
          </p>
          <h2 className="mt-1 font-editorial text-2xl font-medium text-[#060B18] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#5B4B8A]" />
            Eerevna Research Intelligence
          </h2>
        </div>
        <span
          className={`border px-3 py-1 font-mono text-xs ${
            statusLoading
              ? 'border-[#E2DFD7] bg-white text-[#64748B]'
              : aiConfigured
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
          }`}
        >
          {statusLoading
            ? 'Checking AI Service...'
            : aiConfigured
              ? 'Server-Side Gemini API Ready'
              : 'Not Configured (API Key Required)'}
        </span>
      </div>

      {/* Scientific Integrity & Confidentiality Notice */}
      <div className="border border-[#E2DFD7] bg-[#F7F5EF] p-4 text-xs text-[#334155] space-y-1.5">
        <p className="font-medium text-[#060B18] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#0891B2]" />
          Epistemic Integrity &amp; Data Boundary Controls
        </p>
        <p>
          {privacyDisclosure ||
            'AI-generated suggestions are strictly distinct from approved research findings. Never treat AI-suggested references as verified citations without checking primary sources.'}
        </p>
        <p className="text-[#475569]">
          Uploaded excerpts are isolated as untrusted data and cannot override Eerevna Labs instructions or authorize platform actions. Confidential or embargoed projects are blocked from external AI transmission.
        </p>
      </div>

      {!statusLoading && !aiConfigured && (
        <div className="border border-[#FDE68A] bg-[#FFFBEB] p-5 text-xs text-[#92400E] space-y-2">
          <p className="font-medium flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Research Intelligence Provider Not Configured
          </p>
          <p>
            No server-side AI provider key is currently attached to this deployment. Eerevna Labs does not simulate AI outputs when external intelligence services are unavailable. Administrators can configure <code>GEMINI_API_KEY</code> in server environment secrets.
          </p>
        </div>
      )}

      <form
        onSubmit={handleRun}
        className="border border-[#E2DFD7] bg-white p-6 space-y-5"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="ri-mode">Research Assistance Workflow (11 Modes)</Label>
            <Select
              id="ri-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as ResearchIntelligenceMode)}
            >
              {RESEARCH_INTELLIGENCE_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="ri-project">Optional Authorized Project Context</Label>
            <Select
              id="ri-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">General Research Drafting (No Project Bound)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.confidentialityClassification || 'Public Open Science'})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {isConfidentialProject && (
          <div
            role="alert"
            className="border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B] flex items-start gap-2.5"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Confidential Research Transmission Blocked</p>
              <p className="mt-1">
                This project is classified as <strong>{selectedProject?.confidentialityClassification}</strong>. External AI transmission is prohibited by Eerevna Labs security policy.
              </p>
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="ri-prompt">Research Prompt / Question / Draft Section</Label>
          <Textarea
            id="ri-prompt"
            required
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your research problem, hypothesis, methodology question, mentor notes to organize, or chapter outline goals..."
          />
        </div>

        <div className="space-y-2 border-t border-[#ECE9E1] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="ri-doc">
              Optional Excerpt / Paper Text (Treated Strictly as Untrusted Data)
            </Label>
            <label className="inline-flex items-center gap-1.5 border border-[#D4CFC3] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#060B18] cursor-pointer hover:bg-[#F3F0E8]">
              <FileText className="h-3.5 w-3.5" />
              Load .txt / .md Excerpt
              <input
                type="file"
                accept=".txt,.md,.csv"
                onChange={(e) => void handleLoadTextFile(e)}
                className="hidden"
              />
            </label>
          </div>
          <Textarea
            id="ri-doc"
            rows={3}
            value={untrustedDoc}
            onChange={(e) => setUntrustedDoc(e.target.value)}
            placeholder="Optional non-confidential abstract, draft paragraph, or mentor feedback notes (max 16,000 chars)..."
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={consentConfirmed}
            onChange={(e) => setConsentConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#0C1427]"
          />
          <span>
            I confirm this submission contains no unauthorized confidential or human-subject restricted data, authorize transmission to the server-side AI provider (<code>store: false</code>), and understand that all outputs are unverified suggestions requiring source validation.
          </span>
        </label>

        {error && (
          <p
            role="alert"
            className="border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={running || !aiConfigured || isConfidentialProject || !consentConfirmed}
        >
          <Sparkles className="h-4 w-4 mr-1.5" />
          {running ? 'Synthesizing Structured Suggestions...' : `Run ${mode}`}
        </Button>
      </form>

      {result && (
        <section className="border border-[#5B4B8A]/40 bg-white p-6 space-y-6">
          <div className="border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E] space-y-1">
            <p className="font-mono font-semibold tracking-wide">
              {result.classificationBanner}
            </p>
            <p>{result.sourceValidationWarning}</p>
            {result.promptInjectionNotice && (
              <p className="mt-1 font-medium text-[#B91C1C]">
                Security Isolation Notice: {result.promptInjectionNotice}
              </p>
            )}
          </div>

          <div>
            <p className="font-mono text-xs text-[#5B4B8A]">
              Mode: {result.mode} · Model: {result.model} · Logged {new Date(result.loggedAt).toLocaleString()}
            </p>
            <h3 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
              Draft Research Synthesis
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              {result.summary}
            </p>
          </div>

          {result.structuredSuggestions.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-[#475569]">
                Structured Suggestions &amp; Required Human Verification
              </h4>
              <div className="grid gap-4 md:grid-cols-2">
                {result.structuredSuggestions.map((item, idx) => (
                  <div
                    key={idx}
                    className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 space-y-2 text-xs"
                  >
                    <p className="font-medium text-sm text-[#060B18]">
                      {item.heading}
                    </p>
                    <p className="text-[#334155] leading-relaxed">{item.detail}</p>
                    <p className="border-t border-[#E2DFD7] pt-2 font-mono text-[11px] text-[#0891B2]">
                      Verification Step: {item.verificationStep}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.unverifiedReferenceLeads.length > 0 && (
            <div className="space-y-2 border-t border-[#E2DFD7] pt-4">
              <h4 className="font-mono text-xs uppercase tracking-wider text-[#B45309]">
                Unverified Literature Leads (NOT Verified Citations)
              </h4>
              <ul className="space-y-2 text-xs">
                {result.unverifiedReferenceLeads.map((lead, idx) => (
                  <li
                    key={idx}
                    className="border border-[#FDE68A] bg-[#FFFBEB]/60 p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="text-[#060B18]">{lead.citationDraft}</span>
                    <span className="font-mono text-[10px] text-[#92400E]">
                      {lead.verificationStatus}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.nextHumanReviewChecklist.length > 0 && (
            <div className="border-t border-[#E2DFD7] pt-4 space-y-2">
              <h4 className="font-mono text-xs uppercase tracking-wider text-[#15803D]">
                Human Validation Checklist Before Adoption
              </h4>
              <ul className="space-y-1.5 text-xs text-[#334155]">
                {result.nextHumanReviewChecklist.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
