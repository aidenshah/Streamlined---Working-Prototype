import React, { useState, useEffect } from 'react';
import { useDeveloper } from '../context/DeveloperContext.tsx';
import { auth, signOutStaffFirebase } from '../firebase.ts';
import { Code2, KeyRound, X, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';

interface DeveloperLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeveloperLoginModal: React.FC<DeveloperLoginModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { loginDeveloper, setupDeveloperPassword, completeDeveloperGoogleAuth } = useDeveloper();
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(auth.currentUser?.email ?? null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setErrorMessage('');
    setPasscode('');
    setConfirmPasscode('');
    setPendingToken(null);
    setGoogleEmail(auth.currentUser?.email ?? null);
    setIsLoadingStatus(true);

    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: { developerConfigured?: boolean }) => {
        if (!cancelled) {
          setNeedsSetup(!data.developerConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNeedsSetup(false);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingStatus(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (needsSetup) {
      if (passcode.length < 8) {
        setErrorMessage('Password must be at least 8 characters long.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setErrorMessage('Passwords do not match.');
        return;
      }
      setIsSubmitting(true);
      const res = await setupDeveloperPassword(passcode);
      setIsSubmitting(false);
      if (res.ok) {
        setPasscode('');
        setConfirmPasscode('');
        setPendingToken(null);
        onClose();
      } else if (res.needsGoogleAuth && res.pendingToken) {
        setPendingToken(res.pendingToken);
      } else {
        setErrorMessage(res.error || 'Could not configure developer password.');
      }
      return;
    }

    if (!passcode) {
      setErrorMessage('Please enter your developer password.');
      return;
    }

    setIsSubmitting(true);
    const res = await loginDeveloper(passcode);
    setIsSubmitting(false);
    if (res.ok) {
      setPasscode('');
      setPendingToken(null);
      onClose();
    } else if (res.needsGoogleAuth && res.pendingToken) {
      setPendingToken(res.pendingToken);
    } else {
      if (res.needsSetup) {
        setNeedsSetup(true);
      }
      setErrorMessage(res.error || 'Incorrect developer password.');
    }
  };

  const handleGoogleStep = async () => {
    if (!pendingToken) return;
    setErrorMessage('');
    setIsSubmitting(true);
    const res = await completeDeveloperGoogleAuth(pendingToken);
    setIsSubmitting(false);
    setGoogleEmail(auth.currentUser?.email ?? null);
    if (res.ok) {
      setPasscode('');
      setConfirmPasscode('');
      setPendingToken(null);
      onClose();
    } else {
      setErrorMessage(res.error || 'Google sign-in is required for developer access.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A1118]/70 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#9ACDED] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EDF7FD] text-[#1077BF] border border-[#9ACDED] flex items-center justify-center">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0A1118]">
                {pendingToken
                  ? 'Verify Google Staff Account'
                  : needsSetup
                  ? 'Set Developer Password'
                  : 'Developer Mode Sign-In'}
              </h3>
              <p className="text-xs text-slate-500">Restricted system maintenance &amp; site controls</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-slate-400 hover:text-[#0A1118] p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {pendingToken ? (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#EEF9E5] border border-[#6FC934]/60 rounded-xl text-[#0A1118] space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#2C5E0C]">
                <ShieldCheck className="w-4 h-4 text-[#428915]" />
                <span>Step 2 of 2: Google Staff Verification</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-700">
                Developer password verified. Sign in with your authorized staff Google account to unlock Firestore writes.
              </p>
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleStep}
              disabled={isSubmitting}
              className="w-full py-2.5 bg-[#1077BF] hover:bg-[#0B5990] disabled:opacity-60 text-white rounded-lg text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Signing in with Google...' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPendingToken(null);
                setErrorMessage('');
              }}
              className="w-full py-1.5 text-slate-500 hover:text-[#0A1118] text-xs text-center"
            >
              Back
            </button>
          </div>
        ) : (
          <>
            {needsSetup ? (
              <div className="p-3 bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-xs text-[#083D63] space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#0A1118]">
                  <ShieldCheck className="w-4 h-4 text-[#1077BF]" />
                  <span>First-Time Password Setup</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#083D63]/90">
                  No developer password is set yet. Choose a password below (minimum 8 characters), or set{' '}
                  <code>DEVELOPER_PASSWORD</code> in AI Studio <strong>Settings &gt; Secrets</strong> before publishing.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-xs text-[#083D63] space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#0A1118]">
                  <Sparkles className="w-3.5 h-3.5 text-[#1077BF]" />
                  <span>Developer Controls</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#083D63]/90">
                  Authorized developers can add, rename, edit, or delete monitoring sites and manage dashboard text blocks.
                </p>
              </div>
            )}

            {googleEmail && (
              <div className="px-3 py-2 bg-[#F5FAFE] border border-[#9ACDED] rounded-lg text-[11px] text-[#083D63] flex items-center justify-between gap-2">
                <span className="truncate">
                  Google: <strong>{googleEmail}</strong>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutStaffFirebase();
                    setGoogleEmail(null);
                  }}
                  className="text-[#1077BF] font-semibold hover:underline shrink-0"
                >
                  Switch
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {errorMessage && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="developer-password-input"
                  className="block text-xs font-semibold text-[#083D63] mb-1"
                >
                  {needsSetup ? 'New Developer Password' : 'Developer Password'}
                </label>
                <input
                  id="developer-password-input"
                  type="password"
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter developer password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  disabled={isLoadingStatus || isSubmitting}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="developer-confirm-password-input"
                    className="block text-xs font-semibold text-[#083D63] mb-1"
                  >
                    Confirm Developer Password
                  </label>
                  <input
                    id="developer-confirm-password-input"
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    disabled={isLoadingStatus || isSubmitting}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              )}

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={isLoadingStatus || isSubmitting}
                  className="w-full py-2.5 bg-[#1077BF] hover:bg-[#0B5990] disabled:opacity-60 text-white rounded-lg text-sm font-semibold shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Verifying...'
                      : needsSetup
                      ? 'Save Password & Continue'
                      : 'Sign In to Developer Mode'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-1.5 text-slate-500 hover:text-[#0A1118] text-xs text-center"
                >
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
