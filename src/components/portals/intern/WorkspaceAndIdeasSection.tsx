import React, { useState } from 'react';
import {
  History,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
} from '../../ui/Primitives.tsx';
import { authFetch } from '../../../lib/firebase.ts';
import {
  IDEA_VISIBILITIES,
  type IdeaVisibility,
  type ResearchIdea,
  type WorkspaceItem,
  type WorkspaceItemType,
} from '../../../types/research.ts';

const WORKSPACE_TABS: Array<{
  type: WorkspaceItemType;
  label: string;
  metaFields: Array<{ key: string; label: string; placeholder: string }>;
}> = [
  {
    type: 'literature',
    label: 'Literature Review Table',
    metaFields: [
      { key: 'authorsYear', label: 'Authors & Year', placeholder: 'e.g. Vaswani et al., 2017' },
      { key: 'methodology', label: 'Methodology / Dataset', placeholder: 'Core method or corpus' },
      { key: 'gap', label: 'Research Gap / Relevance', placeholder: 'How this informs your study' },
    ],
  },
  {
    type: 'note',
    label: 'Research Notes',
    metaFields: [
      { key: 'topic', label: 'Topic / Section', placeholder: 'e.g. Signal Preprocessing' },
      { key: 'sourceRef', label: 'Reference / Session', placeholder: 'Friday discussion or paper' },
    ],
  },
  {
    type: 'hypothesis',
    label: 'Hypothesis Development',
    metaFields: [
      { key: 'variables', label: 'Independent & Dependent Variables', placeholder: 'Key measurable variables' },
      { key: 'testability', label: 'Validation Criteria', placeholder: 'How falsifiability will be tested' },
    ],
  },
  {
    type: 'experiment',
    label: 'Experiment Logs',
    metaFields: [
      { key: 'runId', label: 'Experiment / Run ID', placeholder: 'e.g. EXP-04' },
      { key: 'metrics', label: 'Observed Metrics', placeholder: 'Precision, latency, error bounds' },
    ],
  },
  {
    type: 'dataset',
    label: 'Dataset References',
    metaFields: [
      { key: 'sourceUrl', label: 'Source URL / Repository', placeholder: 'https://...' },
      { key: 'license', label: 'License & Access Terms', placeholder: 'CC-BY-4.0, MIT, Institutional' },
    ],
  },
  {
    type: 'citation',
    label: 'Citation Management',
    metaFields: [
      { key: 'citationKey', label: 'Citation Key / DOI', placeholder: 'e.g. smith2024forensics or DOI' },
      { key: 'format', label: 'Style', placeholder: 'APA / IEEE / BibTeX' },
    ],
  },
  {
    type: 'manuscript',
    label: 'Manuscript Drafts',
    metaFields: [
      { key: 'section', label: 'Manuscript Section', placeholder: 'Abstract, Methods, Results' },
      { key: 'targetVenue', label: 'Target Venue / Book Chapter', placeholder: 'Planned journal or volume' },
    ],
  },
  {
    type: 'weekly_report',
    label: 'Weekly Progress Reports',
    metaFields: [
      { key: 'weekLabel', label: 'Week / Review Date', placeholder: 'e.g. Week 4 · Friday IST Review' },
      { key: 'hoursSpent', label: 'Logged Hours', placeholder: 'e.g. 12 hrs' },
    ],
  },
];

export function ResearchWorkspaceView({
  items,
  onRefresh,
  onNotify,
}: {
  items: WorkspaceItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [activeType, setActiveType] = useState<WorkspaceItemType>('literature');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [meta, setMeta] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const currentConfig =
    WORKSPACE_TABS.find((t) => t.type === activeType) ?? WORKSPACE_TABS[0];
  const filtered = items.filter((i) => i.itemType === activeType);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/intern/workspace', {
        method: 'POST',
        body: JSON.stringify({
          itemType: activeType,
          title,
          content,
          metadata: meta,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save entry.');
      setTitle('');
      setContent('');
      setMeta({});
      onNotify(`${currentConfig.label} entry recorded.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to save workspace item.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/intern/workspace/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onNotify('Workspace entry deleted.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-4">
        <p className="font-mono text-xs text-[#5B4B8A]">
          Structured Research Notebook
        </p>
        <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
          Research Workspace
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Maintain literature review matrices, research notes, hypotheses,
          experiment logs, datasets, citations, manuscript drafts, and weekly
          progress reports in one persisted workspace.
        </p>
      </div>

      {/* 8 Workspace Sub-Tool Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E2DFD7] pb-4">
        {WORKSPACE_TABS.map((tab) => {
          const count = items.filter((i) => i.itemType === tab.type).length;
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => {
                setActiveType(tab.type);
                setMeta({});
              }}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeType === tab.type
                  ? 'border-[#0C1427] bg-[#0C1427] text-[#FAF9F6]'
                  : 'border-[#E2DFD7] bg-white text-[#475569] hover:border-[#0C1427]'
              }`}
            >
              {tab.label}
              {count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="space-y-4 border border-[#E2DFD7] bg-white p-6"
      >
        <p className="font-mono text-xs text-[#0891B2]">
          Add Entry · {currentConfig.label}
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label htmlFor="ws-title">
              {activeType === 'literature'
                ? 'Paper / Source Title'
                : 'Entry Title'}
            </Label>
            <Input
              id="ws-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Enter ${currentConfig.label.toLowerCase()} title`}
            />
          </div>
          {currentConfig.metaFields.map((field) => (
            <div key={field.key}>
              <Label htmlFor={`ws-meta-${field.key}`}>{field.label}</Label>
              <Input
                id={`ws-meta-${field.key}`}
                value={meta[field.key] || ''}
                onChange={(e) =>
                  setMeta((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                placeholder={field.placeholder}
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <Label htmlFor="ws-content">
              {activeType === 'literature'
                ? 'Key Findings & Critical Synthesis'
                : 'Detailed Content'}
            </Label>
            <Textarea
              id="ws-content"
              required
              minLength={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Document methodology, findings, observations, citations, or weekly progress summary..."
            />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          <Plus className="h-4 w-4" />
          {saving ? 'Saving...' : `Add to ${currentConfig.label}`}
        </Button>
      </form>

      {filtered.length === 0 ? (
        <EmptyState
          kicker={currentConfig.label}
          title={`No ${currentConfig.label.toLowerCase()} entries yet`}
          description="Use the structured form above to log your research artifacts directly to PostgreSQL."
        />
      ) : activeType === 'literature' ? (
        <div className="overflow-x-auto border border-[#E2DFD7] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2DFD7] bg-[#F7F5EF] font-mono text-[11px] text-[#475569]">
              <tr>
                <th className="px-4 py-3">Paper & Authors</th>
                <th className="px-4 py-3">Methodology</th>
                <th className="px-4 py-3">Key Findings</th>
                <th className="px-4 py-3">Gap / Relevance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE9E1]">
              {filtered.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#060B18]">{item.title}</p>
                    {item.metadata.authorsYear && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#5B4B8A]">
                        {item.metadata.authorsYear}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {item.metadata.methodology || '—'}
                  </td>
                  <td className="px-4 py-3 text-[#334155] leading-relaxed">
                    {item.content}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {item.metadata.gap || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="border border-[#E2DFD7] bg-white p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] text-[#64748B]">
                    {new Date(item.updatedAt).toLocaleString()}
                    {Object.entries(item.metadata)
                      .filter(([, v]) => Boolean(v))
                      .map(([, v]) => ` · ${v}`)
                      .join('')}
                  </p>
                  <h3 className="mt-1 font-editorial text-lg font-medium text-[#060B18]">
                    {item.title}
                  </h3>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleDelete(item.id)}
                  title="Delete entry"
                >
                  <Trash2 className="h-4 w-4 text-[#B91C1C]" />
                </Button>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                {item.content}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

interface IdeaFormState {
  id: number | null;
  title: string;
  abstract: string;
  researchProblem: string;
  hypothesis: string;
  methodology: string;
  expectedOutcomes: string;
  referencesText: string;
  collaborationPreferences: string;
  visibility: IdeaVisibility;
  versionNote: string;
}

const EMPTY_IDEA_FORM: IdeaFormState = {
  id: null,
  title: '',
  abstract: '',
  researchProblem: '',
  hypothesis: '',
  methodology: '',
  expectedOutcomes: '',
  referencesText: '',
  collaborationPreferences: '',
  visibility: 'Private',
  versionNote: '',
};

export function ResearchIdeasView({
  ideas,
  onRefresh,
  onNotify,
}: {
  ideas: ResearchIdea[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<IdeaFormState>(EMPTY_IDEA_FORM);
  const [saving, setSaving] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(
    null,
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = form.id
        ? `/api/intern/ideas/${form.id}`
        : '/api/intern/ideas';
      const method = form.id ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify({
          title: form.title,
          abstract: form.abstract,
          researchProblem: form.researchProblem,
          hypothesis: form.hypothesis,
          methodology: form.methodology,
          expectedOutcomes: form.expectedOutcomes,
          referencesText: form.referencesText,
          collaborationPreferences: form.collaborationPreferences,
          visibility: form.visibility,
          versionNote: form.versionNote || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save research idea.');
      setFormOpen(false);
      setForm(EMPTY_IDEA_FORM);
      onNotify(
        form.id
          ? 'Research idea updated with a new timestamped version snapshot.'
          : 'Original research idea recorded privately with UTC timestamp.',
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to save research idea.',
      );
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (idea: ResearchIdea) => {
    setForm({
      id: idea.id,
      title: idea.title,
      abstract: idea.abstract,
      researchProblem: idea.researchProblem,
      hypothesis: idea.hypothesis,
      methodology: idea.methodology,
      expectedOutcomes: idea.expectedOutcomes,
      referencesText: idea.referencesText,
      collaborationPreferences: idea.collaborationPreferences,
      visibility: idea.visibility,
      versionNote: '',
    });
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
        <div>
          <p className="font-mono text-xs text-[#5B4B8A]">
            Private by Default · Timestamped Version History
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#060B18]">
            Original Research Ideas
          </h1>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setForm(EMPTY_IDEA_FORM);
            setFormOpen(!formOpen);
          }}
        >
          <Plus className="h-4 w-4" />
          {formOpen ? 'Close Editor' : 'Record New Idea'}
        </Button>
      </div>

      {/* Explicit non-legal-ownership provenance disclaimer */}
      <div className="flex items-start gap-3 border border-[#E2DFD7] bg-[#F7F5EF] p-4 text-xs leading-relaxed text-[#334155]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#5B4B8A]" />
        <div>
          <strong className="text-[#060B18]">
            Privacy & Provenance Notice:
          </strong>{' '}
          All new research ideas default to <strong>Private</strong> and are
          never visible to mentors or administrators unless you explicitly
          change visibility to <em>Shared with Mentor</em> or request{' '}
          <em>Approved for Public Discovery</em>. Eerevna Labs records UTC
          timestamps and immutable version history for academic transparency,
          and does <strong>not</strong> claim that these records establish legal
          intellectual property ownership or patent priority.
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 border border-[#0C1427] bg-white p-6"
        >
          <h2 className="font-editorial text-xl font-medium text-[#060B18]">
            {form.id
              ? 'Update Research Idea (Creates New Version)'
              : 'Submit Original Research Idea'}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label htmlFor="idea-title">Idea Title</Label>
              <Input
                id="idea-title"
                required
                minLength={5}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="idea-abstract">Abstract</Label>
              <Textarea
                id="idea-abstract"
                required
                minLength={15}
                value={form.abstract}
                onChange={(e) => setForm({ ...form, abstract: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="idea-problem">Research Problem</Label>
              <Textarea
                id="idea-problem"
                required
                minLength={10}
                value={form.researchProblem}
                onChange={(e) =>
                  setForm({ ...form, researchProblem: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="idea-hyp">Hypothesis</Label>
              <Textarea
                id="idea-hyp"
                required
                minLength={10}
                value={form.hypothesis}
                onChange={(e) =>
                  setForm({ ...form, hypothesis: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="idea-method">Methodology</Label>
              <Textarea
                id="idea-method"
                required
                minLength={10}
                value={form.methodology}
                onChange={(e) =>
                  setForm({ ...form, methodology: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="idea-outcomes">Expected Outcomes</Label>
              <Textarea
                id="idea-outcomes"
                required
                minLength={10}
                value={form.expectedOutcomes}
                onChange={(e) =>
                  setForm({ ...form, expectedOutcomes: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="idea-refs">References</Label>
              <Textarea
                id="idea-refs"
                value={form.referencesText}
                onChange={(e) =>
                  setForm({ ...form, referencesText: e.target.value })
                }
                placeholder="Key literature citations, DOIs, or datasets"
              />
            </div>
            <div>
              <Label htmlFor="idea-collab">Collaboration Preferences</Label>
              <Textarea
                id="idea-collab"
                value={form.collaborationPreferences}
                onChange={(e) =>
                  setForm({ ...form, collaborationPreferences: e.target.value })
                }
                placeholder="Co-authorship expectations, mentoring needs, or interdisciplinary partners sought"
              />
            </div>
            <div>
              <Label htmlFor="idea-vis">Visibility Setting</Label>
              <Select
                id="idea-vis"
                value={form.visibility}
                onChange={(e) =>
                  setForm({
                    ...form,
                    visibility: e.target.value as IdeaVisibility,
                  })
                }
              >
                {IDEA_VISIBILITIES.map((vis) => (
                  <option key={vis} value={vis}>
                    {vis}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="idea-vnote">Version Snapshot Note (Optional)</Label>
              <Input
                id="idea-vnote"
                value={form.versionNote}
                onChange={(e) =>
                  setForm({ ...form, versionNote: e.target.value })
                }
                placeholder="e.g. Refined statistical evaluation design"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Recording...' : 'Save Idea Version'}
            </Button>
          </div>
        </form>
      )}

      {ideas.length === 0 ? (
        <EmptyState
          kicker="Private Idea Vault"
          title="No research ideas recorded yet"
          description="Document original hypotheses and methodologies privately by default, with immutable UTC version timestamps."
        />
      ) : (
        <div className="space-y-4">
          {ideas.map((idea) => (
            <article
              key={idea.id}
              className="border border-[#E2DFD7] bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-mono text-xs text-[#5B4B8A]">
                    {idea.visibility === 'Private' && (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    {idea.visibility}
                    {idea.visibility === 'Approved for Public Discovery' &&
                      !idea.adminDiscoveryApproved &&
                      ' (Awaiting Admin Approval)'}{' '}
                    · Version {idea.versionNumber} · Updated{' '}
                    {new Date(idea.updatedAt).toLocaleString()}
                  </p>
                  <h2 className="mt-1 font-editorial text-xl font-medium text-[#060B18]">
                    {idea.title}
                  </h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(idea)}
                >
                  Edit / New Version
                </Button>
              </div>

              <p className="text-sm leading-relaxed text-[#334155]">
                {idea.abstract}
              </p>

              <div className="grid gap-4 border-t border-[#ECE9E1] pt-4 text-xs md:grid-cols-2">
                <div>
                  <p className="font-mono text-[#64748B]">Research Problem</p>
                  <p className="mt-1 text-[#334155]">{idea.researchProblem}</p>
                </div>
                <div>
                  <p className="font-mono text-[#64748B]">Hypothesis</p>
                  <p className="mt-1 text-[#334155]">{idea.hypothesis}</p>
                </div>
                <div>
                  <p className="font-mono text-[#64748B]">Methodology</p>
                  <p className="mt-1 text-[#334155]">{idea.methodology}</p>
                </div>
                <div>
                  <p className="font-mono text-[#64748B]">Expected Outcomes</p>
                  <p className="mt-1 text-[#334155]">{idea.expectedOutcomes}</p>
                </div>
              </div>

              {(idea.referencesText || idea.collaborationPreferences) && (
                <div className="grid gap-4 border-t border-[#ECE9E1] pt-3 text-xs md:grid-cols-2">
                  {idea.referencesText && (
                    <div>
                      <p className="font-mono text-[#64748B]">References</p>
                      <p className="mt-1 text-[#475569]">{idea.referencesText}</p>
                    </div>
                  )}
                  {idea.collaborationPreferences && (
                    <div>
                      <p className="font-mono text-[#64748B]">
                        Collaboration Preferences
                      </p>
                      <p className="mt-1 text-[#475569]">
                        {idea.collaborationPreferences}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="border-t border-[#ECE9E1] pt-3">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedHistoryId(
                      expandedHistoryId === idea.id ? null : idea.id,
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#0891B2] hover:text-[#060B18] cursor-pointer"
                >
                  <History className="h-3.5 w-3.5" />
                  {expandedHistoryId === idea.id ? 'Hide' : 'Show'} Timestamped
                  Version Log ({idea.versionHistory.length})
                </button>
                {expandedHistoryId === idea.id && (
                  <div className="mt-3 space-y-2 border-l border-[#CBD5E1] pl-4 text-xs">
                    {idea.versionHistory.map((v) => (
                      <div key={v.version}>
                        <p className="font-mono text-[#060B18]">
                          v{v.version} · {new Date(v.recordedAt).toUTCString()}
                        </p>
                        <p className="text-[#475569]">
                          {v.title} — {v.summaryNote}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
