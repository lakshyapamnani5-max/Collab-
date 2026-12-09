import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Monitor,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AccountRole, EarlyAccessRecord } from '../lib/earlyAccess';
import { triggerWelcomeEmail } from '../lib/email/client';
import {
  CustomEmailDraft,
  EMAIL_BUILDER_PRESETS,
  buildCustomCollabEmail,
  sanitizeEmailCtaUrl,
} from '../lib/email/welcomeTemplate';

interface AdminEmailBuilderModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  filteredRecords: EarlyAccessRecord[];
  roleFilterLabel: string;
  searchQuery: string;
  initialRecipient?: { email: string; name: string; role: AccountRole } | null;
  onSentSuccess: (notice: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cloneDraft(draft: CustomEmailDraft): CustomEmailDraft {
  return {
    ...draft,
    details: draft.details.map((row) => ({ ...row })),
  };
}

export function AdminEmailBuilderModal({
  open,
  onClose,
  user,
  filteredRecords,
  roleFilterLabel,
  searchQuery,
  initialRecipient,
  onSentSuccess,
}: AdminEmailBuilderModalProps) {
  const [draft, setDraft] = useState<CustomEmailDraft>(() =>
    cloneDraft(EMAIL_BUILDER_PRESETS[0].draft)
  );
  const [activePresetId, setActivePresetId] = useState<string>(
    EMAIL_BUILDER_PRESETS[0].id
  );

  const [recipientMode, setRecipientMode] = useState<'list' | 'single'>('list');
  const [singleEmail, setSingleEmail] = useState('');
  const [singleName, setSingleName] = useState('');
  const [singleRole, setSingleRole] = useState<AccountRole>('Creator');

  const [mobilePane, setMobilePane] = useState<'compose' | 'preview'>('compose');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewRole, setPreviewRole] = useState<AccountRole>('Creator');

  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState<{
    sent: number;
    failed: number;
    total: number;
  } | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Sync recipient mode when modal opens
  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    setProgress(null);
    setMobilePane('compose');
    if (initialRecipient) {
      setRecipientMode('single');
      setSingleEmail(initialRecipient.email);
      setSingleName(initialRecipient.name);
      setSingleRole(initialRecipient.role);
      setPreviewRole(initialRecipient.role);
    } else if (filteredRecords.length === 0) {
      setRecipientMode('single');
    } else {
      setRecipientMode('list');
    }
  }, [open, initialRecipient, filteredRecords.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, sending, onClose]);

  const previewRecipient = useMemo(() => {
    if (recipientMode === 'single') {
      return {
        name: singleName.trim() || 'Maya',
        role: singleRole,
      };
    }
    return {
      name: previewRole === 'Brand' ? 'Studio' : 'Maya',
      role: previewRole,
    };
  }, [recipientMode, singleName, singleRole, previewRole]);

  const renderedPreview = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://collabapp.in';
    return buildCustomCollabEmail(draft, previewRecipient, origin);
  }, [draft, previewRecipient]);

  const ctaUrlInvalid =
    draft.showCta &&
    draft.ctaUrl.trim().length > 0 &&
    !sanitizeEmailCtaUrl(draft.ctaUrl);

  const canSend = useMemo(() => {
    if (sending) return false;
    if (!draft.subject.trim() || !draft.heading.trim()) return false;
    if (!draft.body.trim() && !draft.lead.trim()) return false;
    if (ctaUrlInvalid) return false;
    if (recipientMode === 'list') return filteredRecords.length > 0;
    return EMAIL_PATTERN.test(singleEmail.trim().toLowerCase());
  }, [sending, draft, ctaUrlInvalid, recipientMode, filteredRecords.length, singleEmail]);

  if (!open) return null;

  const handleLoadPreset = (presetId: string) => {
    const preset = EMAIL_BUILDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setDraft(cloneDraft(preset.draft));
    setLocalError(null);
  };

  const handleDetailChange = (
    index: number,
    field: 'label' | 'value',
    value: string
  ) => {
    setActivePresetId('custom');
    setDraft((prev) => ({
      ...prev,
      details: prev.details.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      ),
    }));
  };

  const handleAddDetailRow = () => {
    if (draft.details.length >= 4) return;
    setActivePresetId('custom');
    setDraft((prev) => ({
      ...prev,
      details: [...prev.details, { label: '', value: '' }],
    }));
  };

  const handleRemoveDetailRow = (index: number) => {
    setActivePresetId('custom');
    setDraft((prev) => ({
      ...prev,
      details: prev.details.filter((_, idx) => idx !== index),
    }));
  };

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(renderedPreview.html);
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 1800);
    } catch {
      setLocalError('Could not copy HTML to clipboard.');
    }
  };

  const handleSend = async () => {
    if (!canSend) return;
    setLocalError(null);

    let targets: Array<{ email: string; name: string; role: AccountRole }> = [];
    if (recipientMode === 'single') {
      const cleaned = singleEmail.trim().toLowerCase();
      if (!EMAIL_PATTERN.test(cleaned)) {
        setLocalError('Please enter a valid recipient email address.');
        return;
      }
      targets = [{ email: cleaned, name: singleName.trim(), role: singleRole }];
    } else {
      targets = filteredRecords.map((r) => ({
        email: r.email,
        name: r.name,
        role: r.role,
      }));
    }

    if (targets.length === 0) return;

    setSending(true);
    setProgress({ sent: 0, failed: 0, total: targets.length });

    let sent = 0;
    let failed = 0;
    let lastError = '';

    try {
      const idToken = await user.getIdToken();
      for (let i = 0; i < targets.length; i += 1) {
        const target = targets[i];
        const result = await triggerWelcomeEmail({
          email: target.email,
          name: target.name,
          role: target.role,
          template: 'custom',
          allowResend: true,
          idToken,
          custom: draft,
        });

        if (result.sent) {
          sent += 1;
        } else {
          failed += 1;
          lastError = result.message;
        }

        setProgress({ sent, failed, total: targets.length });

        // Pace batch requests cleanly within Resend's 2 req/sec limit
        if (i < targets.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }

      if (sent > 0 && failed === 0) {
        onSentSuccess(
          sent === 1
            ? `Custom HTML email "${draft.subject.trim()}" sent to ${targets[0].email}.`
            : `Custom HTML email "${draft.subject.trim()}" sent to all ${sent} recipient(s).`
        );
        onClose();
      } else if (sent > 0 && failed > 0) {
        onSentSuccess(
          `Sent custom email to ${sent} of ${targets.length} recipient(s).`
        );
        setLocalError(`${failed} email(s) failed: ${lastError}`);
      } else {
        setLocalError(lastError || 'Unable to send custom email.');
      }
    } catch {
      setLocalError('Unable to verify your admin session before sending.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-builder-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
    >
      <div className="flex flex-col w-full max-w-6xl h-[92vh] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D0818] shadow-2xl">
        {/* Top Builder Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5 bg-[#0A0614]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A348F5]/35 bg-[#7928E8]/15 text-[#C34CFF]">
              <Sparkles className="w-4 h-4" strokeWidth={1.7} />
            </div>
            <div className="min-w-0">
              <h2
                id="email-builder-title"
                className="text-sm font-medium text-white truncate"
              >
                COLLAB Email Builder
              </h2>
              <p className="text-[11px] text-[#AAA4B7] truncate">
                Same COLLAB obsidian design · Supports{' '}
                <code className="text-[#C34CFF]">{'{{name}}'}</code> and{' '}
                <code className="text-[#C34CFF]">{'{{role}}'}</code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Starter Presets */}
            <div className="hidden md:flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
              {EMAIL_BUILDER_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={sending}
                    onClick={() => handleLoadPreset(preset.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#7928E8] text-white'
                        : 'text-[#AAA4B7] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Mobile Compose/Preview Switcher */}
            <div className="flex lg:hidden items-center gap-1 rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
              <button
                type="button"
                onClick={() => setMobilePane('compose')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  mobilePane === 'compose'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Compose
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  mobilePane === 'preview'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Preview
              </button>
            </div>

            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              aria-label="Close email builder"
              className="rounded-lg p-1.5 text-[#AAA4B7] transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split Workspace */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT PANE: Compose Controls */}
          <div
            className={`${
              mobilePane === 'compose' ? 'flex' : 'hidden'
            } lg:flex lg:col-span-5 flex-col min-h-0 border-r border-white/[0.08] bg-[#0D0818]`}
          >
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Mobile Preset Row */}
              <div className="md:hidden">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7] mb-2">
                  Starter Preset
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {EMAIL_BUILDER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={sending}
                      onClick={() => handleLoadPreset(preset.id)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        activePresetId === preset.id
                          ? 'border-[#A348F5] bg-[#7928E8]/25 text-white'
                          : 'border-white/[0.08] bg-[#080610] text-[#AAA4B7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recipients Block */}
              <div className="rounded-xl border border-white/[0.08] bg-[#080610] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]">
                    Recipients
                  </span>
                  <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0D0818] p-0.5">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => setRecipientMode('list')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        recipientMode === 'list'
                          ? 'bg-[#7928E8] text-white'
                          : 'text-[#AAA4B7] hover:text-white'
                      }`}
                    >
                      Inbox List ({filteredRecords.length})
                    </button>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => setRecipientMode('single')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        recipientMode === 'single'
                          ? 'bg-[#7928E8] text-white'
                          : 'text-[#AAA4B7] hover:text-white'
                      }`}
                    >
                      Single Email
                    </button>
                  </div>
                </div>

                {recipientMode === 'list' ? (
                  <p className="text-xs leading-relaxed text-[#AAA4B7]">
                    {filteredRecords.length > 0 ? (
                      <>
                        Will send to{' '}
                        <span className="font-medium text-white tabular-nums">
                          {filteredRecords.length}
                        </span>{' '}
                        recipient(s) matching your current inbox filter (
                        <span className="text-white">{roleFilterLabel}</span>
                        {searchQuery.trim()
                          ? `, search "${searchQuery.trim()}"`
                          : ''}
                        ). Each email is personalized automatically.
                      </>
                    ) : (
                      'Your current inbox filter has 0 recipients. Switch to Single Email to send to any address.'
                    )}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="builder-single-email"
                        className="text-[11px] text-[#AAA4B7]"
                      >
                        To Email
                      </label>
                      {user.email && (
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => {
                            setSingleEmail(user.email || '');
                            setSingleName(user.displayName?.split(' ')[0] || '');
                          }}
                          className="text-[11px] text-[#C34CFF] hover:underline"
                        >
                          Use my email (test)
                        </button>
                      )}
                    </div>
                    <input
                      id="builder-single-email"
                      type="email"
                      value={singleEmail}
                      onChange={(e) => setSingleEmail(e.target.value)}
                      disabled={sending}
                      placeholder="recipient@example.com"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#0D0818] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/45 focus:border-[#A348F5] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={singleName}
                        onChange={(e) => setSingleName(e.target.value)}
                        disabled={sending}
                        placeholder="Name (optional)"
                        aria-label="Recipient name"
                        className="w-full rounded-lg border border-white/[0.1] bg-[#0D0818] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/45 focus:border-[#A348F5] focus:outline-none"
                      />
                      <select
                        value={singleRole}
                        onChange={(e) => setSingleRole(e.target.value as AccountRole)}
                        disabled={sending}
                        aria-label="Recipient account track"
                        className="w-full rounded-lg border border-white/[0.1] bg-[#0D0818] px-3 py-2 text-xs text-white focus:border-[#A348F5] focus:outline-none"
                      >
                        <option value="Creator" className="bg-[#080610]">
                          Creator
                        </option>
                        <option value="Brand" className="bg-[#080610]">
                          Brand
                        </option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Subject & Header Copy */}
              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="builder-subject"
                    className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                  >
                    Subject Line *
                  </label>
                  <input
                    id="builder-subject"
                    type="text"
                    maxLength={160}
                    value={draft.subject}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setDraft((prev) => ({ ...prev, subject: e.target.value }));
                    }}
                    disabled={sending}
                    placeholder="Welcome to COLLAB — Launch update"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3.5 py-2.5 text-sm text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="builder-eyebrow"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                    >
                      Eyebrow Tag
                    </label>
                    <input
                      id="builder-eyebrow"
                      type="text"
                      maxLength={60}
                      value={draft.eyebrow}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setDraft((prev) => ({ ...prev, eyebrow: e.target.value }));
                      }}
                      disabled={sending}
                      placeholder="PRE-RELEASE UPDATE"
                      className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="builder-heading"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                    >
                      Headline *
                    </label>
                    <input
                      id="builder-heading"
                      type="text"
                      maxLength={160}
                      value={draft.heading}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setDraft((prev) => ({ ...prev, heading: e.target.value }));
                      }}
                      disabled={sending}
                      placeholder="Hello, {{name}}."
                      className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="builder-lead"
                    className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                  >
                    Highlight Intro Line (Optional)
                  </label>
                  <input
                    id="builder-lead"
                    type="text"
                    maxLength={240}
                    value={draft.lead}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setDraft((prev) => ({ ...prev, lead: e.target.value }));
                    }}
                    disabled={sending}
                    placeholder="Bold white intro sentence under the headline"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3.5 py-2 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="builder-body"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                    >
                      Message Body *
                    </label>
                    <span className="text-[10px] text-[#AAA4B7]/65">
                      Blank line = new paragraph
                    </span>
                  </div>
                  <textarea
                    id="builder-body"
                    rows={5}
                    maxLength={4000}
                    value={draft.body}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setDraft((prev) => ({ ...prev, body: e.target.value }));
                    }}
                    disabled={sending}
                    placeholder="Write your message here..."
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none resize-y"
                  />
                </div>
              </div>

              {/* Optional Details Card */}
              <div className="rounded-xl border border-white/[0.08] bg-[#080610] p-3.5 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]">
                    Info Details Card
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showDetails}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setDraft((prev) => ({
                        ...prev,
                        showDetails: e.target.checked,
                        details:
                          prev.details.length === 0
                            ? [{ label: 'Account Track', value: '{{role}}' }]
                            : prev.details,
                      }));
                    }}
                    disabled={sending}
                    className="h-4 w-4 accent-[#A348F5] rounded"
                  />
                </label>

                {draft.showDetails && (
                  <div className="space-y-2 pt-1">
                    {draft.details.map((row, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={60}
                          value={row.label}
                          onChange={(e) =>
                            handleDetailChange(index, 'label', e.target.value)
                          }
                          disabled={sending}
                          placeholder="Label"
                          aria-label={`Detail row ${index + 1} label`}
                          className="w-2/5 rounded-lg border border-white/[0.1] bg-[#0D0818] px-2.5 py-1.5 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={120}
                          value={row.value}
                          onChange={(e) =>
                            handleDetailChange(index, 'value', e.target.value)
                          }
                          disabled={sending}
                          placeholder="Value"
                          aria-label={`Detail row ${index + 1} value`}
                          className="flex-1 rounded-lg border border-white/[0.1] bg-[#0D0818] px-2.5 py-1.5 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => handleRemoveDetailRow(index)}
                          aria-label="Remove detail row"
                          className="rounded-lg p-1.5 text-[#AAA4B7] hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {draft.details.length < 4 && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={handleAddDetailRow}
                        className="inline-flex items-center gap-1 text-[11px] text-[#C34CFF] hover:text-white transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add row</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Optional Closing Note */}
              <div>
                <label
                  htmlFor="builder-closing"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]"
                >
                  Closing Note (Optional)
                </label>
                <textarea
                  id="builder-closing"
                  rows={2}
                  maxLength={600}
                  value={draft.closingNote}
                  onChange={(e) => {
                    setActivePresetId('custom');
                    setDraft((prev) => ({ ...prev, closingNote: e.target.value }));
                  }}
                  disabled={sending}
                  placeholder="Optional line above the button..."
                  className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#080610] px-3.5 py-2 text-xs leading-relaxed text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none resize-y"
                />
              </div>

              {/* Optional CTA Button */}
              <div className="rounded-xl border border-white/[0.08] bg-[#080610] p-3.5 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#AAA4B7]">
                    Action Button (CTA)
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showCta}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setDraft((prev) => ({ ...prev, showCta: e.target.checked }));
                    }}
                    disabled={sending}
                    className="h-4 w-4 accent-[#A348F5] rounded"
                  />
                </label>

                {draft.showCta && (
                  <div className="space-y-2.5 pt-1">
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.ctaLabel}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setDraft((prev) => ({ ...prev, ctaLabel: e.target.value }));
                      }}
                      disabled={sending}
                      placeholder="Button label (e.g. Follow @_collab_app)"
                      aria-label="CTA button label"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#0D0818] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:border-[#A348F5] focus:outline-none"
                    />
                    <input
                      type="url"
                      value={draft.ctaUrl}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setDraft((prev) => ({ ...prev, ctaUrl: e.target.value }));
                      }}
                      disabled={sending}
                      placeholder="https://collabapp.in"
                      aria-label="CTA button URL"
                      className={`w-full rounded-lg border bg-[#0D0818] px-3 py-2 text-xs text-white placeholder:text-[#AAA4B7]/40 focus:outline-none ${
                        ctaUrlInvalid
                          ? 'border-rose-500/60 focus:border-rose-400'
                          : 'border-white/[0.1] focus:border-[#A348F5]'
                      }`}
                    />
                    {ctaUrlInvalid && (
                      <p className="text-[11px] text-rose-300">
                        Enter a full URL starting with https:// or mailto:
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANE: Live HTML Preview */}
          <div
            className={`${
              mobilePane === 'preview' ? 'flex' : 'hidden'
            } lg:flex lg:col-span-7 flex-col min-h-0 bg-[#07050E]`}
          >
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5 bg-[#0A0614]">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#AAA4B7] truncate">
                  <span className="text-white/50">Subject:</span>{' '}
                  <span className="text-white font-medium">
                    {renderedPreview.subject}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {recipientMode === 'list' && (
                  <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
                    {(['Creator', 'Brand'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPreviewRole(r)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                          previewRole === r
                            ? 'bg-white/12 text-white'
                            : 'text-[#AAA4B7] hover:text-white'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}

                <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    title="Desktop preview"
                    aria-label="Desktop preview"
                    className={`rounded-md p-1 transition-colors ${
                      previewViewport === 'desktop'
                        ? 'bg-[#7928E8] text-white'
                        : 'text-[#AAA4B7] hover:text-white'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    title="Mobile preview"
                    aria-label="Mobile preview"
                    className={`rounded-md p-1 transition-colors ${
                      previewViewport === 'mobile'
                        ? 'bg-[#7928E8] text-white'
                        : 'text-[#AAA4B7] hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Live Sandboxed Preview Frame */}
            <div className="flex-1 min-h-0 overflow-auto flex justify-center p-3 sm:p-4 bg-[#06040C]">
              <div
                className={`h-full transition-all duration-200 overflow-hidden rounded-xl border border-white/[0.08] bg-[#080610] ${
                  previewViewport === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                }`}
              >
                <iframe
                  title="COLLAB Custom Email Live HTML Preview"
                  sandbox=""
                  srcDoc={renderedPreview.html}
                  className="w-full h-full border-0 bg-[#080610]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3.5 bg-[#0A0614]">
          <div className="min-w-0 flex-1">
            {localError ? (
              <div className="flex items-center gap-2 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="truncate">{localError}</span>
              </div>
            ) : progress ? (
              <div className="flex items-center gap-3 text-xs text-white/90">
                {sending && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A348F5]" />
                )}
                <span>
                  {sending ? 'Sending custom email…' : 'Send complete'}{' '}
                  <span className="font-mono tabular-nums text-[#AAA4B7]">
                    ({progress.sent + progress.failed}/{progress.total} · Sent:{' '}
                    {progress.sent}
                    {progress.failed > 0 ? ` · Failed: ${progress.failed}` : ''})
                  </span>
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#AAA4B7] truncate">
                Sending from <span className="text-white">COLLAB</span> via verified
                Resend domain
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyHtml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0D0818] px-3 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:border-white/25 hover:text-white"
            >
              {copiedHtml ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>HTML Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy HTML</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="rounded-lg border border-white/[0.12] px-3.5 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:text-white disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSend}
              onClick={handleSend}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7928E8] via-[#A348F5] to-[#C34CFF] px-4 py-2 text-xs font-medium text-white transition-all hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {sending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>
                    {recipientMode === 'list'
                      ? `Send to ${filteredRecords.length} Recipient${
                          filteredRecords.length === 1 ? '' : 's'
                        }`
                      : 'Send Custom Email'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
