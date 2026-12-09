import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { CollabLogoMark } from '../components/CollabLogoMark';
import { PageShell } from '../components/PageShell';
import {
  AccountRole,
  EarlyAccessRecord,
  EarlyAccessRepositoryError,
  earlyAccessRepository,
  isValidEmail,
} from '../lib/earlyAccess';
import { triggerWelcomeEmail } from '../lib/email/client';
import { useRouter } from '../lib/router';

export function EarlyAccessPage() {
  const { navigate, searchParams } = useRouter();
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const initialRoleParam = searchParams.get('role');
  const resolvedRole: AccountRole =
    initialRoleParam === 'Brand' ? 'Brand' : 'Creator';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AccountRole>(resolvedRole);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<EarlyAccessRecord | null>(null);
  const [welcomeEmailSent, setWelcomeEmailSent] = useState(false);

  useEffect(() => {
    const param = searchParams.get('role');
    if (param === 'Creator' || param === 'Brand') {
      setRole(param);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setWelcomeEmailSent(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      emailInputRef.current?.focus();
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage(
        'Please enter a valid email address (for example, name@domain.com).'
      );
      emailInputRef.current?.focus();
      return;
    }

    setSubmitting(true);

    try {
      const record = await earlyAccessRepository.register({
        name,
        email: trimmedEmail,
        role,
      });

      // Automatically dispatch the HTML pre-release welcome email (non-blocking if mail provider isn't configured yet)
      const emailResult = await triggerWelcomeEmail({
        email: record.email,
        name: record.name,
        role: record.role,
      });

      setWelcomeEmailSent(emailResult.sent);
      setSubmittedRecord(record);
      setName('');
      setEmail('');
    } catch (err) {
      if (err instanceof EarlyAccessRepositoryError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'We could not save your registration right now. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <div className="relative overflow-hidden pt-28 pb-24 lg:pt-36 lg:pb-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-[380px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.18)_0%,transparent_70%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-xl px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <div className="flex justify-center mb-5">
              <CollabLogoMark size="nav" />
            </div>
            <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
              EARLY ACCESS
            </p>
            <h1 className="mt-4 text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white text-balance">
              Request your invitation.
            </h1>
            <p className="mt-3.5 text-[15px] leading-relaxed text-[#AAA4B7]">
              Join the first wave of creators and brands shaping COLLAB.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10 rounded-2xl border border-white/[0.09] bg-[#0D0818] p-6 sm:p-8"
          >
            {submittedRecord ? (
              <div role="status" aria-live="polite" className="py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#A348F5]/35 bg-[#7928E8]/15 text-[#C34CFF]">
                  <CheckCircle2 className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <h2 className="mt-5 text-xl font-medium text-white">
                  Welcome to COLLAB — you have been selected for pre-release.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#AAA4B7]">
                  Registered <span className="text-white">{submittedRecord.email}</span>{' '}
                  as <span className="text-white">{submittedRecord.role}</span>.
                </p>
                <p className="mt-4 text-xs leading-relaxed text-[#AAA4B7]/75">
                  {welcomeEmailSent
                    ? `A pre-release welcome email has been sent to ${submittedRecord.email}.`
                    : 'We will reach out directly as pre-release invitations open.'}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setErrorMessage(null);
                    }}
                    className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:border-white/30"
                  >
                    Register another email
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="rounded-full px-5 py-2.5 text-xs text-[#AAA4B7] transition-colors hover:text-white"
                  >
                    Return home
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <span
                    id="account-type-label"
                    className="block text-xs font-medium text-[#AAA4B7] mb-2.5"
                  >
                    Account type
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="account-type-label"
                    className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#080610] p-1"
                  >
                    {(['Creator', 'Brand'] as const).map((option) => {
                      const selected = role === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setRole(option)}
                          className={`rounded-lg py-2.5 px-4 text-sm transition-all duration-200 whitespace-nowrap ${
                            selected
                              ? 'bg-[#7928E8] text-white font-medium shadow-[0_4px_18px_-6px_rgba(121,40,232,0.85)]'
                              : 'text-[#AAA4B7] hover:text-white'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="collab-name"
                    className="flex items-center justify-between text-xs font-medium text-[#AAA4B7] mb-2"
                  >
                    <span>Name</span>
                    <span className="font-normal text-[#AAA4B7]/60">Optional</span>
                  </label>
                  <input
                    id="collab-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or studio"
                    maxLength={120}
                    disabled={submitting}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#080610] px-4 py-3 text-sm text-white placeholder:text-[#AAA4B7]/45 transition-colors focus:border-[#A348F5] focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="collab-email"
                    className="block text-xs font-medium text-[#AAA4B7] mb-2"
                  >
                    Email address <span className="text-[#C34CFF]">*</span>
                  </label>
                  <input
                    ref={emailInputRef}
                    id="collab-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="you@domain.com"
                    aria-invalid={errorMessage ? 'true' : 'false'}
                    aria-describedby={errorMessage ? 'early-access-error' : undefined}
                    disabled={submitting}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#080610] px-4 py-3 text-sm text-white placeholder:text-[#AAA4B7]/45 transition-colors focus:border-[#A348F5] focus:outline-none disabled:opacity-60"
                  />
                </div>

                {errorMessage && (
                  <div
                    id="early-access-error"
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-3.5 py-3 text-xs leading-relaxed text-rose-200"
                  >
                    <AlertCircle
                      className="w-4 h-4 shrink-0 mt-0.5 text-rose-400"
                      strokeWidth={1.7}
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-6 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(121,40,232,0.75)] transition-all duration-200 hover:brightness-110 disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Reserving your spot…</span>
                    </>
                  ) : (
                    <>
                      <span>Join Early Access</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        strokeWidth={1.8}
                      />
                    </>
                  )}
                </button>

                <p className="pt-1 text-center text-[11px] leading-relaxed text-[#AAA4B7]/75">
                  No spam, ever. We use your email solely to send your COLLAB early
                  access invitation.{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/privacy');
                    }}
                    className="text-[#AAA4B7] underline decoration-white/20 underline-offset-4 hover:text-white transition-colors"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </PageShell>
  );
}
