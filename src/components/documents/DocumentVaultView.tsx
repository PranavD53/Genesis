import React, { useEffect, useRef, useState } from 'react';
import { FileText, FileUp, Image as ImageIcon, Loader2, ShieldCheck } from 'lucide-react';
import { GlassPanel } from '../ui/GlassPanel';
import { getBusinessId, useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../services/toast';
import { dayKey } from '../../services/checkIn';
import {
  DOCUMENT_CATEGORIES,
  FILE_TYPES,
  FOLDER_NAMES,
  daysUntil,
  deleteDocument,
  listDocuments,
  longDay,
  openDocument,
  updateDocument,
  uploadDocument,
  vaultProblem,
  type DocumentCategory,
  type VaultDocument
} from '../../services/vault';
import { inputClass, labelClass, primaryButton } from '../money/shared';

const rowButton =
  'min-h-[36px] px-3 rounded-lg text-xs font-semibold text-muted hover:text-ink hover:bg-ink/5 transition-colors disabled:opacity-50';

const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** How soon a document expires, as a short label and its colours; null when it doesn't. */
function expiryBadge(expiresOn: string | null, today: string): { label: string; tone: string } | null {
  if (!expiresOn) return null;
  const days = daysUntil(expiresOn, today);
  if (days < 0) return { label: `Expired on ${longDay(expiresOn)}`, tone: 'text-negative bg-negative/10' };
  if (days === 0) return { label: 'Expires today', tone: 'text-negative bg-negative/10' };
  if (days <= 30) return { label: `Expires in ${days} day${days === 1 ? '' : 's'}`, tone: 'text-caution bg-caution/10' };
  return { label: `Valid till ${longDay(expiresOn)}`, tone: 'text-muted bg-ink/5' };
}

const reminderNote = (doc: VaultDocument) => (doc.remindOn ? ` Nova will email you on ${longDay(doc.remindOn)} to renew it.` : '');

/** The venture's document vault: uploads filed by Nova into folders, with their expiry dates and renewal reminders. */
export const DocumentVaultView: React.FC = () => {
  const { venture, addDocumentAlerts } = useVenture();
  const { user, openAuthModal } = useAuth();
  const ventureId = getBusinessId(venture);
  const usable = Boolean(user) && Boolean(venture.businessDNA?.isConstructed) && !venture.isDemoMode;
  const [docs, setDocs] = useState<VaultDocument[] | null>(null);
  const [filing, setFiling] = useState(true);
  const [loadProblem, setLoadProblem] = useState('');
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [dragging, setDragging] = useState(false);
  const today = dayKey(new Date());
  // An upload that finishes after the founder switched ventures doesn't join the other venture's list.
  const ventureRef = useRef(ventureId);
  ventureRef.current = ventureId;

  useEffect(() => {
    setDocs(null);
    setLoadProblem('');
    if (!usable) return;
    let stopped = false;
    listDocuments(ventureId).then(
      r => {
        if (stopped) return;
        setDocs(r.documents);
        setFiling(r.filing);
      },
      () => !stopped && setLoadProblem("Your documents couldn't be loaded. Check your connection, then open this page again.")
    );
    return () => {
      stopped = true;
    };
  }, [usable, ventureId]);

  // A new or changed expiry date reaches the venture's alerts straight away.
  useEffect(() => {
    if (docs) addDocumentAlerts(docs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docs]);

  const fileAll = async (files: File[]) => {
    const forVenture = ventureId;
    const problems: string[] = [];
    setProblem('');
    for (const file of files) {
      setBusy(file.name);
      try {
        const { document, read } = await uploadDocument(file, forVenture, venture.startupDetails.name);
        if (ventureRef.current !== forVenture) continue;
        setDocs(prev => [document, ...(prev ?? [])]);
        toast.success(
          read
            ? `Filed ${document.title} under ${FOLDER_NAMES[document.category]}.${reminderNote(document)}`
            : `Saved ${document.title} under Other. Use Edit to name it, file it and add its expiry date.`
        );
      } catch (err) {
        problems.push(files.length > 1 ? `${file.name}: ${vaultProblem(err)}` : vaultProblem(err));
      }
    }
    setBusy('');
    setProblem(problems.join(' '));
  };

  if (!usable) {
    return (
      <Page>
        <GlassPanel padding="large" className="space-y-4 max-w-2xl">
          <p className="text-sm text-body leading-relaxed">
            {!user
              ? 'Sign in to keep your documents here. Each file is encrypted, and Nova reminds you before renewals.'
              : venture.isDemoMode
                ? 'Documents are kept for your own ventures, not the demo. Start your own venture to use the vault.'
                : 'Your document vault opens once your venture is built.'}
          </p>
          {!user && (
            <button type="button" onClick={() => openAuthModal('signin')} className={primaryButton}>
              Sign in
            </button>
          )}
        </GlassPanel>
      </Page>
    );
  }

  const renewals = (docs ?? [])
    .filter(d => d.expiresOn && daysUntil(d.expiresOn, today) <= 60)
    .sort((a, b) => (a.expiresOn! < b.expiresOn! ? -1 : 1));

  return (
    <Page>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <aside className="space-y-6 min-w-0 lg:col-start-2 lg:row-start-1" aria-label="Add documents">
          <GlassPanel padding="medium" className="space-y-4">
            <div
              onDragOver={e => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault();
                setDragging(false);
                if (!busy) void fileAll(Array.from(e.dataTransfer.files));
              }}
              className={`rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                dragging ? 'border-brand bg-brand/5' : 'border-ink/15'
              }`}
            >
              <FileUp className="w-6 h-6 mx-auto text-brand" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-ink">Drop PDFs or photos here</p>
              <p className="mt-1 text-xs text-muted">PDF, JPG, PNG or WebP, up to 5 MB each.</p>
              <label
                className={`${primaryButton} mt-4 inline-flex items-center gap-2 cursor-pointer focus-within:ring-2 focus-within:ring-brand/40 ${
                  busy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                Choose files
                <input
                  type="file"
                  multiple
                  accept={FILE_TYPES.join(',')}
                  className="sr-only"
                  disabled={Boolean(busy)}
                  onChange={e => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = '';
                    if (files.length > 0) void fileAll(files);
                  }}
                />
              </label>
            </div>
            <p role="status" aria-live="polite" className="text-sm text-ink empty:hidden flex items-center gap-2">
              {busy && (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-brand shrink-0" aria-hidden="true" />
                  {filing ? `Reading and filing ${busy}…` : `Saving ${busy}…`}
                </>
              )}
            </p>
            {problem && (
              <p role="alert" className="text-sm text-negative leading-relaxed">
                {problem}
              </p>
            )}
            <p className="flex items-start gap-2 text-xs text-muted leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
              <span>
                Don't upload anything that shows a password, PIN or OTP.
                {filing
                  ? ' Nova checks every document and won’t keep one that does.'
                  : ' Automatic filing isn’t set up on this server, so new documents go to Other for you to name and file.'}
              </span>
            </p>
          </GlassPanel>

          {renewals.length > 0 && (
            <GlassPanel padding="medium" className="space-y-3">
              <h2 className="text-sm font-bold text-ink">Renewals coming up</h2>
              <ul className="space-y-3">
                {renewals.map(d => {
                  const badge = expiryBadge(d.expiresOn, today)!;
                  return (
                    <li key={d.id} className="text-sm leading-relaxed">
                      <span className="block font-semibold text-ink">{d.title || d.fileName}</span>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${badge.tone}`}>{badge.label}</span>
                      {d.remindOn && <span className="block mt-1 text-xs text-muted">Nova emails you on {longDay(d.remindOn)}.</span>}
                    </li>
                  );
                })}
              </ul>
            </GlassPanel>
          )}
        </aside>

        <div className="space-y-6 min-w-0 lg:col-start-1 lg:row-start-1">
          {loadProblem ? (
            <p role="alert" className="text-sm text-negative">
              {loadProblem}
            </p>
          ) : docs === null ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Loading your documents…
            </p>
          ) : docs.length === 0 ? (
            <GlassPanel padding="large" className="space-y-2">
              <h2 className="text-sm font-bold text-brand">No documents yet</h2>
              <p className="text-sm text-body leading-relaxed">
                Start with the papers that expire: your FSSAI or trade licence, GST registration, shop and establishment
                licence and rent agreement. Nova files each one and keeps track of its renewal.
              </p>
            </GlassPanel>
          ) : (
            DOCUMENT_CATEGORIES.map(category => {
              const inFolder = docs.filter(d => d.category === category);
              if (inFolder.length === 0) return null;
              return (
                <section key={category} aria-labelledby={`folder-${category}`} className="space-y-2">
                  <h2 id={`folder-${category}`} className="text-sm font-bold text-ink">
                    {FOLDER_NAMES[category]} <span className="font-normal text-muted">({inFolder.length})</span>
                  </h2>
                  <GlassPanel padding="none">
                    <ul className="divide-y divide-ink/10">
                      {inFolder.map(d => (
                        <DocumentRow
                          key={d.id}
                          doc={d}
                          today={today}
                          onSaved={saved => setDocs(prev => (prev ?? []).map(x => (x.id === saved.id ? saved : x)))}
                          onRemoved={id => setDocs(prev => (prev ?? []).filter(x => x.id !== id))}
                        />
                      ))}
                    </ul>
                  </GlassPanel>
                </section>
              );
            })
          )}
        </div>
      </div>
    </Page>
  );
};

const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="w-full min-h-screen pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
    <div className="w-full max-w-6xl mx-auto space-y-8 text-left">
      <header className="space-y-2 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">Documents</h1>
        <p className="text-body leading-relaxed">
          Keep your licences, registrations, bills and agreements in one place. Nova names and files each document, notes
          when it expires and emails you a month and a week before it's due for renewal. Files are encrypted before
          they're stored.
        </p>
      </header>
      {children}
    </div>
  </div>
);

const DocumentRow: React.FC<{
  doc: VaultDocument;
  today: string;
  onSaved: (doc: VaultDocument) => void;
  onRemoved: (id: string) => void;
}> = ({ doc, today, onSaved, onRemoved }) => {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const title = doc.title || doc.fileName;
  const badge = expiryBadge(doc.expiresOn, today);
  const Icon = doc.mimeType === 'application/pdf' ? FileText : ImageIcon;

  const open = () => {
    setProblem('');
    openDocument(doc).catch(err => setProblem(vaultProblem(err)));
  };

  const remove = async () => {
    setWorking(true);
    try {
      await deleteDocument(doc.id);
      onRemoved(doc.id);
      toast.info(`Deleted ${title}.`);
    } catch (err) {
      setProblem(vaultProblem(err));
      setWorking(false);
    }
  };

  return (
    <li className="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-sm font-semibold text-ink break-words">{title}</h3>
            {badge && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${badge.tone}`}>{badge.label}</span>}
          </div>
          {doc.summary && <p className="text-sm text-body leading-relaxed">{doc.summary}</p>}
          <p className="text-xs text-muted break-words">
            {doc.fileName}, {fileSize(doc.size)}, added{' '}
            {new Date(doc.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>

          {mode === 'view' && (
            <div className="flex flex-wrap gap-1 pt-1 -ml-3">
              <button type="button" onClick={open} aria-label={`Open ${title}`} className={rowButton}>
                Open
              </button>
              <button type="button" onClick={() => setMode('edit')} aria-label={`Edit ${title}`} className={rowButton}>
                Edit
              </button>
              <button
                type="button"
                onClick={() => setMode('delete')}
                aria-label={`Delete ${title}`}
                className={`${rowButton} hover:text-negative`}
              >
                Delete
              </button>
            </div>
          )}

          {mode === 'delete' && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <p className="text-sm text-ink">Delete {title} for good? The file can't be brought back.</p>
              <button
                type="button"
                onClick={remove}
                disabled={working}
                className="min-h-[36px] px-3 rounded-lg text-xs font-bold text-negative bg-negative/10 hover:bg-negative/20 transition-colors disabled:opacity-50"
              >
                Delete
              </button>
              <button type="button" onClick={() => setMode('view')} className={rowButton}>
                Keep it
              </button>
            </div>
          )}

          {mode === 'edit' && (
            <EditForm
              doc={doc}
              onCancel={() => setMode('view')}
              onSaved={saved => {
                onSaved(saved);
                setMode('view');
              }}
            />
          )}

          {problem && (
            <p role="alert" className="text-sm text-negative pt-1">
              {problem}
            </p>
          )}
        </div>
      </div>
    </li>
  );
};

const EditForm: React.FC<{ doc: VaultDocument; onCancel: () => void; onSaved: (doc: VaultDocument) => void }> = ({
  doc,
  onCancel,
  onSaved
}) => {
  const [title, setTitle] = useState(doc.title);
  const [category, setCategory] = useState<DocumentCategory>(doc.category);
  const [expiresOn, setExpiresOn] = useState(doc.expiresOn ?? '');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = title.trim();
    if (!name) return setProblem('Give the document a name.');
    const patch: Parameters<typeof updateDocument>[1] = {};
    if (name !== doc.title) patch.title = name;
    if (category !== doc.category) patch.category = category;
    if ((expiresOn || null) !== doc.expiresOn) patch.expiresOn = expiresOn || null;
    if (Object.keys(patch).length === 0) return onCancel();
    setSaving(true);
    try {
      const { document } = await updateDocument(doc.id, patch);
      onSaved(document);
      toast.success(`Saved ${document.title}.${patch.expiresOn !== undefined ? reminderNote(document) : ''}`);
    } catch (err) {
      setProblem(vaultProblem(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="pt-3 space-y-3" aria-label={`Edit ${doc.title || doc.fileName}`}>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block">
          <span className={labelClass}>Name</span>
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={80} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Folder</span>
          <select value={category} onChange={e => setCategory(e.target.value as DocumentCategory)} className={inputClass}>
            {DOCUMENT_CATEGORIES.map(c => (
              <option key={c} value={c}>
                {FOLDER_NAMES[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>Expires on (leave empty if it doesn't)</span>
          <input type="date" value={expiresOn} onChange={e => setExpiresOn(e.target.value)} className={inputClass} />
        </label>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-negative">
          {problem}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className={rowButton}>
          Cancel
        </button>
      </div>
    </form>
  );
};
