import React, { useState, useEffect } from 'react';
import {
  Bell,
  AlertTriangle,
  ShieldAlert,
  ClipboardList,
  MessageSquare,
  UploadCloud,
  Bot,
  Edit3,
  X,
  ChevronDown,
  ChevronUp,
  Lock,
  LogIn,
  ShieldCheck
} from 'lucide-react';
import { ActiveModule, CoordinatorAnnouncement } from '../types.ts';
import { EditableBlock } from './EditableBlock.tsx';
import { useDeveloper } from '../context/DeveloperContext.tsx';
import { DeveloperLoginModal } from './DeveloperLoginModal.tsx';
import {
  auth,
  isUserAuthorizedStaff,
  signInStaffWithGoogle,
  signOutStaffFirebase,
  ensureInitialDataSeeded,
} from '../firebase.ts';

interface HeaderProps {
  activeModule: ActiveModule;
  setActiveModule: (module: ActiveModule) => void;
  isCoordinatorMode: boolean;
  setIsCoordinatorMode: (val: boolean) => void;
  isCoordinatorLoggedIn: boolean;
  onCoordinatorLoginSuccess: (token: string) => void;
  onCoordinatorLogout: () => void;
  announcements: CoordinatorAnnouncement[];
  onUpdateAnnouncement?: (announcement: CoordinatorAnnouncement) => void;
  onAddAnnouncement?: (announcement: CoordinatorAnnouncement) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  setActiveModule,
  isCoordinatorMode,
  setIsCoordinatorMode,
  isCoordinatorLoggedIn,
  onCoordinatorLoginSuccess,
  onCoordinatorLogout,
  announcements,
  onAddAnnouncement,
}) => {
  const { isDevLoggedIn, openContentManager } = useDeveloper();
  const [showDevLoginModal, setShowDevLoginModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [needsCoordSetup, setNeedsCoordSetup] = useState(false);
  const [pendingCoordToken, setPendingCoordToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(auth.currentUser?.email ?? null);
  const [isCheckingAuthStatus, setIsCheckingAuthStatus] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showEditAnnouncementModal, setShowEditAnnouncementModal] = useState(false);
  const [isAnnouncementExpanded, setIsAnnouncementExpanded] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annPriority, setAnnPriority] = useState<'normal' | 'urgent'>('normal');

  useEffect(() => {
    if (!showLoginModal) return;
    let cancelled = false;
    setLoginError('');
    setLoginPassword('');
    setConfirmPassword('');
    setPendingCoordToken(null);
    setGoogleEmail(auth.currentUser?.email ?? null);
    setIsCheckingAuthStatus(true);

    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: { coordinatorConfigured?: boolean }) => {
        if (!cancelled) {
          setNeedsCoordSetup(!data.coordinatorConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNeedsCoordSetup(false);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsCheckingAuthStatus(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [showLoginModal]);

  const activeAnnouncements = announcements.filter((a) => a.active);
  const latestAnnouncement = activeAnnouncements[0];

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;

    if (onAddAnnouncement) {
      const now = Date.now();
      onAddAnnouncement({
        id: `ann-${now}`,
        title: annTitle.trim(),
        message: annMessage.trim(),
        date: new Date(now).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        createdAt: now,
        priority: annPriority,
        author: 'Jian Smith (StreamWatch Coordinator)',
        active: true,
      });
    }

    setAnnTitle('');
    setAnnMessage('');
    setShowEditAnnouncementModal(false);
    setIsAnnouncementExpanded(true);
  };

  const finishCoordinatorAuth = async (token: string) => {
    const authorized = await isUserAuthorizedStaff(auth.currentUser);
    if (!authorized) {
      setPendingCoordToken(token);
      return;
    }
    await ensureInitialDataSeeded();
    onCoordinatorLoginSuccess(token);
    setShowLoginModal(false);
    setLoginPassword('');
    setConfirmPassword('');
    setPendingCoordToken(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (needsCoordSetup) {
      if (loginPassword.length < 8) {
        setLoginError('Password must be at least 8 characters long.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setLoginError('Passwords do not match.');
        return;
      }

      setIsLoggingIn(true);
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'coordinator', password: loginPassword }),
        });
        const data = (await res.json()) as { token?: string; error?: string };
        if (!res.ok || !data.token) {
          setLoginError(data.error || 'Could not configure coordinator password.');
          return;
        }
        await finishCoordinatorAuth(data.token);
      } catch {
        setLoginError('Unable to reach authentication server. Please try again.');
      } finally {
        setIsLoggingIn(false);
      }
      return;
    }

    if (!loginPassword) {
      setLoginError('Please enter your coordinator password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'coordinator', password: loginPassword }),
      });
      const data = (await res.json()) as { token?: string; error?: string; needsSetup?: boolean };
      if (!res.ok || !data.token) {
        if (data.needsSetup) {
          setNeedsCoordSetup(true);
        }
        setLoginError(data.error || 'Incorrect password. Coordinator access denied.');
        return;
      }
      await finishCoordinatorAuth(data.token);
    } catch {
      setLoginError('Unable to reach authentication server. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleCoordGoogleStep = async () => {
    if (!pendingCoordToken) return;
    setLoginError('');
    setIsLoggingIn(true);
    const googleRes = await signInStaffWithGoogle();
    setIsLoggingIn(false);
    setGoogleEmail(auth.currentUser?.email ?? null);
    if (!googleRes.ok) {
      setLoginError(googleRes.error);
      return;
    }
    onCoordinatorLoginSuccess(pendingCoordToken);
    setShowLoginModal(false);
    setLoginPassword('');
    setConfirmPassword('');
    setPendingCoordToken(null);
  };

  const handleLogout = () => {
    onCoordinatorLogout();
  };

  const handleStaffSelect = (value: string) => {
    if (value === 'coord-login') setShowLoginModal(true);
    else if (value === 'dev-login') setShowDevLoginModal(true);
    else if (value === 'dev-cms') openContentManager();
    else if (value === 'toggle-coord') setIsCoordinatorMode(!isCoordinatorMode);
    else if (value === 'coord-logout') handleLogout();
  };

  return (
    /* NOT STICKY: Scrolls naturally with the page */
    <header className="bg-white border-b border-[#9ACDED]/70 relative">
      {/* 1. Slim Top Bar: Org Name + Single Staff Menu */}
      <div className="bg-[#0A1118] text-white text-xs sm:text-sm px-4 sm:px-6 py-2 flex items-center justify-between gap-4 border-b border-[#1077BF]/40">
        <div className="flex items-center gap-2 truncate">
          <EditableBlock
            blockKey="header_org_name"
            defaultText="The Watershed Institute"
            className="font-semibold text-white truncate"
          />
          <span className="text-[#9ACDED]/60 hidden sm:inline">·</span>
          <EditableBlock
            blockKey="header_season"
            defaultText="2026 Season"
            className="text-[#9ACDED] hidden sm:inline"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isCoordinatorLoggedIn || isDevLoggedIn ? (
            <select
              aria-label="Staff Actions"
              value=""
              onChange={(e) => handleStaffSelect(e.target.value)}
              className="bg-[#1077BF] text-white text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg border border-[#9ACDED]/50 focus:outline-none focus:ring-2 focus:ring-[#6FC934] cursor-pointer"
            >
              <option value="" disabled>
                {isCoordinatorLoggedIn
                  ? `Jian (${isCoordinatorMode ? 'Coordinator' : 'Volunteer View'})`
                  : 'Staff Menu'}
              </option>
              {isCoordinatorLoggedIn && (
                <option value="toggle-coord">
                  {isCoordinatorMode ? 'Preview Volunteer View' : 'Switch to Coordinator Mode'}
                </option>
              )}
              {isDevLoggedIn ? (
                <option value="dev-cms">Open Text & Protocol CMS</option>
              ) : (
                <option value="dev-login">Developer Sign In</option>
              )}
              {isCoordinatorLoggedIn && <option value="coord-logout">Log Out Coordinator</option>}
            </select>
          ) : (
            <select
              aria-label="Staff Sign In"
              value=""
              onChange={(e) => handleStaffSelect(e.target.value)}
              className="bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#9ACDED] cursor-pointer"
            >
              <option value="" disabled className="text-[#0A1118]">
                Staff Sign In
              </option>
              <option value="coord-login" className="text-[#0A1118]">
                Coordinator Login (Jian)
              </option>
              <option value="dev-login" className="text-[#0A1118]">
                Developer Mode Login
              </option>
            </select>
          )}
        </div>
      </div>

      {/* 2. Clean Brand Row + Collapsed Notice */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1077BF] via-[#0E68A7] to-[#428915] flex items-center justify-center text-white shadow-xs shrink-0 border border-[#9ACDED]/40">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
              </svg>
            </div>
            <div className="min-w-0">
              <EditableBlock
                as="h1"
                blockKey="header_title"
                defaultText="StreamWatch Volunteer Hub"
                className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#0A1118] leading-snug block"
              />
              <EditableBlock
                as="p"
                blockKey="header_subtitle"
                defaultText="The Watershed Institute · Water Monitoring"
                className="text-xs sm:text-sm text-slate-600 leading-snug"
              />
            </div>
          </div>

          {/* Collapsible Notice Button */}
          {latestAnnouncement && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsAnnouncementExpanded(!isAnnouncementExpanded)}
                aria-expanded={isAnnouncementExpanded}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                  latestAnnouncement.priority === 'urgent'
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
                    : 'bg-[#EDF7FD] hover:bg-[#DFF1FB] border-[#9ACDED] text-[#083D63]'
                }`}
              >
                {latestAnnouncement.priority === 'urgent' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                ) : (
                  <Bell className="w-4 h-4 text-[#1077BF] shrink-0" />
                )}
                <span>Notice</span>
                {isAnnouncementExpanded ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>

              {isCoordinatorMode && (
                <button
                  type="button"
                  onClick={() => setShowEditAnnouncementModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-[#9ACDED] hover:bg-[#EDF7FD] text-sm font-semibold text-[#083D63] whitespace-nowrap"
                >
                  <Edit3 className="w-4 h-4 text-[#1077BF]" />
                  <span>Post</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Expanded Notice Content (Hidden until clicked) */}
        {latestAnnouncement && isAnnouncementExpanded && (
          <div
            className={`p-4 rounded-xl border text-sm sm:text-base space-y-1 ${
              latestAnnouncement.priority === 'urgent'
                ? 'bg-amber-50 border-amber-300 text-[#0A1118]'
                : 'bg-[#EDF7FD] border-[#9ACDED] text-[#0A1118]'
            }`}
          >
            <div className="font-bold text-[#0A1118]">
              {latestAnnouncement.title} · <span className="font-normal text-slate-600">{latestAnnouncement.date}</span>
            </div>
            <p className="text-slate-700 leading-relaxed">{latestAnnouncement.message}</p>
          </div>
        )}

        {/* 3. Large, Clear Module Buttons */}
        <nav className="pt-2 border-t border-slate-100" aria-label="Dashboard Sections">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full">
            <button
              type="button"
              onClick={() => setActiveModule('tracking')}
              className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all border whitespace-nowrap ${
                activeModule === 'tracking'
                  ? 'bg-[#1077BF] text-white border-[#0B5990] shadow-xs'
                  : 'bg-[#EDF7FD] text-[#083D63] border-[#9ACDED] hover:bg-[#DFF1FB]'
              }`}
            >
              <ClipboardList className={`w-5 h-5 shrink-0 ${activeModule === 'tracking' ? 'text-[#6FC934]' : 'text-[#1077BF]'}`} />
              <span>Tracking</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('forum')}
              className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all border whitespace-nowrap ${
                activeModule === 'forum'
                  ? 'bg-[#0A1118] text-white border-[#0A1118] shadow-xs'
                  : 'bg-white text-[#0A1118] border-slate-300 hover:border-[#9ACDED] hover:bg-[#F5FAFE]'
              }`}
            >
              <MessageSquare className={`w-5 h-5 shrink-0 ${activeModule === 'forum' ? 'text-[#6FC934]' : 'text-[#1077BF]'}`} />
              <span>Forum</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('upload')}
              className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all border whitespace-nowrap ${
                activeModule === 'upload'
                  ? 'bg-[#0A1118] text-white border-[#0A1118] shadow-xs'
                  : 'bg-white text-[#0A1118] border-slate-300 hover:border-[#9ACDED] hover:bg-[#F5FAFE]'
              }`}
            >
              <UploadCloud className={`w-5 h-5 shrink-0 ${activeModule === 'upload' ? 'text-[#9ACDED]' : 'text-[#1077BF]'}`} />
              <span>Upload</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('chatbot')}
              className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all border whitespace-nowrap ${
                activeModule === 'chatbot'
                  ? 'bg-[#0A1118] text-white border-[#0A1118] shadow-xs'
                  : 'bg-white text-[#0A1118] border-slate-300 hover:border-[#9ACDED] hover:bg-[#F5FAFE]'
              }`}
            >
              <Bot className={`w-5 h-5 shrink-0 ${activeModule === 'chatbot' ? 'text-[#6FC934]' : 'text-[#428915]'}`} />
              <span>Help Chat</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Coordinator Add Announcement Modal */}
      {showEditAnnouncementModal && (
        <div className="fixed inset-0 bg-[#0A1118]/65 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-[#9ACDED] overflow-hidden">
            <div className="bg-[#0A1118] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#1077BF]/40">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#6FC934]" />
                <h3 className="font-semibold text-sm">Post Coordinator Announcement (Jian)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditAnnouncementModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Announcement Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  placeholder="e.g. Weather Alert: High Flow on Stony Brook"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Message Content
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={4000}
                  placeholder="Provide clear, concise instructions for volunteers..."
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Priority Level
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={annPriority === 'normal'}
                      onChange={() => setAnnPriority('normal')}
                      className="text-[#1077BF] focus:ring-[#1077BF]"
                    />
                    <span>Normal (Sky Blue banner)</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={annPriority === 'urgent'}
                      onChange={() => setAnnPriority('urgent')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>Urgent / Safety Warning (Amber banner)</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditAnnouncementModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-lg text-xs font-semibold shadow-xs"
                >
                  Publish Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. COORDINATOR LOGIN MODAL (JIAN SMITH ONLY) */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-[#0A1118]/65 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#9ACDED] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EDF7FD] text-[#1077BF] flex items-center justify-center border border-[#9ACDED]">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0A1118]">
                    {pendingCoordToken
                      ? 'Verify Google Staff Account'
                      : needsCoordSetup
                      ? 'Set Coordinator Password'
                      : 'Coordinator Login'}
                  </h3>
                  <span className="text-xs text-slate-500">Staff access for StreamWatch Coordinator</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowLoginModal(false);
                  setLoginError('');
                  setPendingCoordToken(null);
                }}
                className="text-slate-400 hover:text-[#0A1118] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pendingCoordToken ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-[#EEF9E5] border border-[#6FC934]/60 rounded-xl text-[#0A1118] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#2C5E0C]">
                    <ShieldCheck className="w-4 h-4 text-[#428915]" />
                    <span>Step 2 of 2: Google Staff Verification</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-700">
                    Coordinator password verified. Sign in with your authorized staff Google account to unlock cloud edits.
                  </p>
                </div>

                {loginError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {loginError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCoordGoogleStep}
                  disabled={isLoggingIn}
                  className="w-full py-2.5 bg-[#1077BF] hover:bg-[#0B5990] disabled:opacity-60 text-white rounded-lg text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isLoggingIn ? 'Signing in with Google...' : 'Continue with Google'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPendingCoordToken(null);
                    setLoginError('');
                  }}
                  className="w-full py-1.5 text-slate-500 hover:text-[#0A1118] text-xs text-center"
                >
                  Back
                </button>
              </div>
            ) : (
              <>
                {needsCoordSetup ? (
                  <div className="p-3 bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-xs text-[#083D63] space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[#0A1118]">
                      <ShieldCheck className="w-4 h-4 text-[#1077BF]" />
                      <span>First-Time Password Setup</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#083D63]/90">
                      No coordinator password is set yet. Choose a password below (minimum 8 characters), or set{' '}
                      <code>COORDINATOR_PASSWORD</code> in AI Studio <strong>Settings &gt; Secrets</strong> before publishing.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-[#EEF9E5] border border-[#6FC934]/60 rounded-xl text-xs text-[#0A1118] space-y-1">
                    <strong className="block font-semibold text-[#2C5E0C]">Are you a watershed volunteer?</strong>
                    <p className="text-[11px] leading-relaxed text-slate-700">
                      You do <strong>not</strong> need to log in or create an account. All volunteer schedules, site records, data sheets, and forums are open without signing in.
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

                <form onSubmit={handleLoginSubmit} className="space-y-3.5 text-xs">
                  {loginError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      {loginError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="coordinator-password-input"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      {needsCoordSetup ? 'New Coordinator Password' : 'Coordinator Password'}
                    </label>
                    <input
                      id="coordinator-password-input"
                      type="password"
                      required
                      autoComplete={needsCoordSetup ? 'new-password' : 'current-password'}
                      placeholder={needsCoordSetup ? 'Minimum 8 characters' : 'Enter coordinator password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      disabled={isCheckingAuthStatus || isLoggingIn}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF]"
                    />
                  </div>

                  {needsCoordSetup && (
                    <div>
                      <label
                        htmlFor="coordinator-confirm-password-input"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Confirm Coordinator Password
                      </label>
                      <input
                        id="coordinator-confirm-password-input"
                        type="password"
                        required
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={isCheckingAuthStatus || isLoggingIn}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1077BF]"
                      />
                    </div>
                  )}

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      type="submit"
                      disabled={isCheckingAuthStatus || isLoggingIn}
                      className="w-full py-2.5 bg-[#1077BF] hover:bg-[#0B5990] disabled:opacity-60 text-white rounded-lg text-sm font-semibold shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>
                        {isLoggingIn
                          ? 'Verifying...'
                          : needsCoordSetup
                          ? 'Save Password & Continue'
                          : 'Log In as Coordinator'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowLoginModal(false);
                        setLoginError('');
                        setPendingCoordToken(null);
                      }}
                      className="w-full py-1.5 text-slate-500 hover:text-[#0A1118] text-xs text-center"
                    >
                      Return to Volunteer Dashboard (No login)
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* 6. DEVELOPER MODE LOGIN MODAL */}
      <DeveloperLoginModal
        isOpen={showDevLoginModal}
        onClose={() => setShowDevLoginModal(false)}
      />
    </header>
  );
};
