import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileUp,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { Button, Input, Label, Select, Textarea } from '../ui/Primitives.tsx';
import type { ProtectedDocumentRecord } from '../../types/research.ts';

export function PrivacyAndProtectedVaultPanel() {
  const [docs, setDocs] = useState<ProtectedDocumentRecord[]>([]);
  const [confidentialityLevel, setConfidentialityLevel] = useState<string>('Confidential');
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [complaintCategory, setComplaintCategory] = useState<
    | 'Authorship Dispute'
    | 'Research Ethics'
    | 'Mentorship Concern'
    | 'Platform Conduct'
    | 'Credential Issue'
    | 'Privacy Request'
  >('Privacy Request');
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintBody, setComplaintBody] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDocs = async () => {
    try {
      const res = await authFetch('/api/files');
      if (res.ok) {
        const data = await res.json();
        setDocs(data.documents ?? []);
      }
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Protected files must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

      const res = await authFetch('/api/files/upload', {
        method: 'POST',
        body: JSON.stringify({
          originalName: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Content: base64Data.includes(',') ? base64Data.split(',')[1] : base64Data,
          confidentialityLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Upload rejected.');
        return;
      }
      setStatusMsg(`"${file.name}" encrypted into protected storage.`);
      await loadDocs();
    } catch {
      setErrorMsg('Unable to upload protected document.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSignedDownload = async (docId: number) => {
    setErrorMsg(null);
    const res = await authFetch(`/api/files/${docId}/sign`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.url) {
      setErrorMsg(data.error || 'Unable to generate signed download link.');
      return;
    }
    const a = document.createElement('a');
    a.href = data.url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDataExport = async () => {
    setExporting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/privacy/export', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Data export failed.');
        return;
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `eerevna-labs-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Your personal data archive (JSON) has been downloaded and logged.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeletionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await authFetch('/api/privacy/deletion-request', {
      method: 'POST',
      body: JSON.stringify({ reason: deletionReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not submit account deletion request.');
      return;
    }
    setDeletionReason('');
    setStatusMsg(
      'Account deletion request logged and public showcase consent disabled immediately. Administration will process it under the platform retention policy.',
    );
  };

  const handleFormalComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await authFetch('/api/complaints', {
      method: 'POST',
      body: JSON.stringify({
        category: complaintCategory,
        subject: complaintSubject,
        details: complaintBody,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not file governance complaint.');
      return;
    }
    setComplaintSubject('');
    setComplaintBody('');
    setStatusMsg(`Governance case #${data.complaint.id} filed for administrator review.`);
  };

  return (
    <div className="space-y-8 border-t border-[#E5DFD0] pt-8">
      <div>
        <p className="font-mono text-xs text-[#1D4F91]">
          Data Rights · Protected Document Vault · Governance Escalation
        </p>
        <h2 className="mt-1 font-editorial text-xl font-medium text-[#061129]">
          Privacy Controls, Data Export &amp; Protected Documents
        </h2>
      </div>

      {statusMsg && (
        <p className="border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#15803D]">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]"
        >
          {errorMsg}
        </p>
      )}

      {/* Protected File Upload & Signed Download Vault */}
      <section className="border border-[#E5DFD0] bg-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-editorial text-lg font-medium text-[#061129] flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#1D4F91]" />
              Protected Document Storage (Signed 120s Downloads)
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Upload CVs, affiliation proofs, manuscripts, or ethics documents (PDF, TXT, CSV, PNG, JPEG · max 5 MB). Files are never exposed publicly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-56">
            <Label>Confidentiality Tier</Label>
            <Select
              value={confidentialityLevel}
              onChange={(e) => setConfidentialityLevel(e.target.value)}
            >
              <option value="Confidential">Confidential (CV / Proof)</option>
              <option value="Restricted">Restricted (Ethics / Sensitive)</option>
              <option value="Internal">Internal Research Draft</option>
              <option value="Portfolio">Portfolio / Reference</option>
            </Select>
          </div>
          <label className="inline-flex items-center gap-2 border border-[#0B1F4B] bg-[#0B1F4B] px-4 py-2 text-xs font-medium text-[#FAF9F5] cursor-pointer hover:bg-[#132E6B]">
            <FileUp className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : 'Upload Protected File'}
            <input
              type="file"
              accept=".pdf,.txt,.csv,.png,.jpg,.jpeg"
              onChange={(e) => void handleFileUpload(e)}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {docs.length > 0 && (
          <div className="divide-y divide-[#ECE7DA] border-t border-[#ECE7DA] pt-2">
            {docs.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[#061129]">{d.originalName}</p>
                  <p className="font-mono text-[#64748B]">
                    {d.confidentialityLevel} · {(d.sizeBytes / 1024).toFixed(1)} KB ·{' '}
                    {new Date(d.uploadedAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleSignedDownload(d.id)}
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Signed Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Personal Data Export & Account Deletion */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-[#E5DFD0] bg-white p-6 space-y-4">
          <h3 className="font-editorial text-lg font-medium text-[#061129] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1D4F91]" />
            Export My Personal Data
          </h3>
          <p className="text-xs leading-relaxed text-[#475569]">
            Download a machine-readable JSON copy of your Eerevna Labs profile, applications, tasks, research journal, contributions, credentials, and protected document metadata.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={exporting}
            onClick={() => void handleDataExport()}
          >
            <Download className="h-4 w-4 mr-1.5" />
            {exporting ? 'Preparing Archive…' : 'Download Personal Data (JSON)'}
          </Button>
        </section>

        <form
          onSubmit={handleDeletionRequest}
          className="border border-[#FECACA] bg-white p-6 space-y-3"
        >
          <h3 className="font-editorial text-lg font-medium text-[#061129] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
            Request Account Deletion
          </h3>
          <p className="text-xs text-[#475569]">
            Submitting a deletion request immediately revokes public showcase consent and queues your account for formal privacy review under our data retention policy.
          </p>
          <Input
            required
            value={deletionReason}
            onChange={(e) => setDeletionReason(e.target.value)}
            placeholder="Brief reason for account deletion request"
          />
          <Button type="submit" variant="outline">
            Submit Deletion Request
          </Button>
        </form>
      </div>

      {/* Formal Governance Complaint / Ethics Escalation */}
      <form
        onSubmit={handleFormalComplaint}
        className="border border-[#E5DFD0] bg-white p-6 space-y-4"
      >
        <h3 className="font-editorial text-lg font-medium text-[#061129]">
          File Formal Governance Complaint or Ethics Escalation
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Case Category</Label>
            <Select
              value={complaintCategory}
              onChange={(e) =>
                setComplaintCategory(e.target.value as typeof complaintCategory)
              }
            >
              <option value="Authorship Dispute">Authorship Dispute</option>
              <option value="Research Ethics">Research Ethics</option>
              <option value="Mentorship Concern">Mentorship Concern</option>
              <option value="Platform Conduct">Platform Conduct</option>
              <option value="Credential Issue">Credential Issue</option>
              <option value="Privacy Request">Privacy Request</option>
            </Select>
          </div>
          <div>
            <Label>Subject</Label>
            <Input
              required
              value={complaintSubject}
              onChange={(e) => setComplaintSubject(e.target.value)}
              placeholder="Concise summary of the issue"
            />
          </div>
        </div>
        <div>
          <Label>Detailed Statement</Label>
          <Textarea
            required
            rows={3}
            value={complaintBody}
            onChange={(e) => setComplaintBody(e.target.value)}
            placeholder="Describe relevant dates, project context, and requested review..."
          />
        </div>
        <Button type="submit" variant="outline">
          Submit Formal Case to Administration
        </Button>
      </form>
    </div>
  );
}
