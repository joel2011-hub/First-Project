import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Lock,
  MailPlus,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  addApprovedInvite,
  removeApprovedInvite,
  subscribeAllUsers,
  subscribeInvites,
  updateAccessSettings,
  updateUserAccessStatus,
} from '../services/firestoreSync';
import type { AccessMode, AccessSettings, ApprovedInvite, UserProfile } from '../types';

interface AccessControlViewProps {
  currentAdmin: UserProfile;
  accessSettings: AccessSettings | null;
  onSettingsUpdated: (next: AccessSettings) => void;
}

export function AccessControlView({
  currentAdmin,
  accessSettings,
  onSettingsUpdated,
}: AccessControlViewProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<ApprovedInvite[]>([]);
  const [accessMode, setAccessMode] = useState<AccessMode>(
    accessSettings?.accessMode ?? 'approval'
  );
  const [welcomeNote, setWelcomeNote] = useState(
    accessSettings?.welcomeNote ??
      "Sign in with your Google account to request access to Joel's High School study workspace (Grades 10–12)."
  );
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [savingGate, setSavingGate] = useState(false);
  const [addingInvite, setAddingInvite] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsubUsers = subscribeAllUsers(setUsers);
    const unsubInvites = subscribeInvites(setInvites);
    return () => {
      unsubUsers();
      unsubInvites();
    };
  }, []);

  useEffect(() => {
    if (accessSettings) {
      setAccessMode(accessSettings.accessMode);
      setWelcomeNote(accessSettings.welcomeNote);
    }
  }, [accessSettings]);

  const handleSaveGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGate(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await updateAccessSettings(currentAdmin.uid, accessMode, welcomeNote);
      onSettingsUpdated({
        accessMode,
        welcomeNote: welcomeNote.trim(),
        updatedBy: currentAdmin.uid,
      });
      setFeedback('Sign-in gate policy saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update gate policy.');
    } finally {
      setSavingGate(false);
    }
  };

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inviteEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg('Please enter a valid student email address.');
      return;
    }
    setAddingInvite(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await addApprovedInvite(currentAdmin.uid, trimmed, inviteNote);
      setInviteEmail('');
      setInviteNote('');
      setFeedback(`Pre-approved ${trimmed} for immediate sign-in.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add invite.');
    } finally {
      setAddingInvite(false);
    }
  };

  const handleChangeUserStatus = async (
    target: UserProfile,
    nextStatus: 'active' | 'pending' | 'revoked'
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await updateUserAccessStatus(target.uid, nextStatus);
      setFeedback(
        `Updated ${target.displayName} (${target.email}) to ${nextStatus}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update student status.');
    }
  };

  const pendingUsers = users.filter((u) => u.status === 'pending');

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
              <ShieldCheck className="h-4 w-4" />
              <span>Owner Access Control · {currentAdmin.email}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              Sign-In Gate &amp; Student Approvals
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Control who can enter Joel&apos;s Study APP. Require your approval before new students get in, pre-approve specific Google emails, or open access.
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3 text-right">
            <p className="text-xs font-medium text-slate-500">Pending Requests</p>
            <p className="font-display text-2xl font-bold tabular-nums text-slate-950">
              {pendingUsers.length}
            </p>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm text-emerald-800">
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-2.5 text-sm text-red-700">
            {errorMsg}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gate Policy Form */}
        <section className="glass-panel lg:col-span-6 rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-950">
            Entry Gate Policy
          </h2>
          <form onSubmit={handleSaveGate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccessMode('approval')}
                aria-pressed={accessMode === 'approval'}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  accessMode === 'approval'
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs'
                    : 'border-slate-200 bg-white/80 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-950">
                  <Lock className="h-4 w-4 text-blue-600" />
                  <span>Approval Required</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  New students must wait for your approval or an invite before entering.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccessMode('open')}
                aria-pressed={accessMode === 'open'}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  accessMode === 'open'
                    ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                    : 'border-slate-200 bg-white/80 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-950">
                  <Unlock className="h-4 w-4 text-emerald-600" />
                  <span>Open Google Access</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Any verified Google account enters automatically after signing in.
                </p>
              </button>
            </div>

            <div>
              <label
                htmlFor="gate-welcome-note"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
              >
                Sign-In Gate Message
              </label>
              <textarea
                id="gate-welcome-note"
                rows={3}
                maxLength={240}
                value={welcomeNote}
                onChange={(e) => setWelcomeNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={savingGate}
              className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors min-h-[42px] cursor-pointer"
            >
              {savingGate ? 'Saving Policy…' : 'Save Gate Policy'}
            </button>
          </form>
        </section>

        {/* Pre-Approved Email Invites */}
        <section className="glass-panel lg:col-span-6 rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <MailPlus className="h-5 w-5 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-950">
              Pre-Approved Student Emails
            </h2>
          </div>

          <form onSubmit={handleAddInvite} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="invite-email" className="sr-only">
                  Student Google Email
                </label>
                <input
                  id="invite-email"
                  type="email"
                  required
                  maxLength={128}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="student@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label htmlFor="invite-note" className="sr-only">
                  Note (optional)
                </label>
                <input
                  id="invite-note"
                  type="text"
                  maxLength={120}
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  placeholder="Note (e.g., Grade 11 Biology)"
                  className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={addingInvite}
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors min-h-[42px] cursor-pointer"
            >
              {addingInvite ? 'Adding…' : 'Pre-Approve Email'}
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {invites.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No pre-approved emails yet. Students who sign in without an invite will appear below as pending requests.
              </p>
            ) : (
              invites.map((inv) => (
                <div
                  key={inv.id}
                  className="glass-subtle rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{inv.email}</p>
                    {inv.note && (
                      <p className="text-xs text-slate-500 truncate">{inv.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeApprovedInvite(inv.id)}
                    aria-label={`Remove invite for ${inv.email}`}
                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Student Accounts Roster */}
      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-slate-700" />
            <h2 className="font-display text-lg font-bold text-slate-950">
              Registered Accounts ({users.length})
            </h2>
          </div>
        </div>

        <div className="divide-y divide-slate-200/70">
          {users.map((user) => {
            const isSelf = user.uid === currentAdmin.uid;
            return (
              <div
                key={user.uid}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm text-slate-950 truncate">
                      {user.displayName}
                    </p>
                    <span className="text-xs font-medium text-slate-500">
                      Grade {user.grade}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                        user.role === 'admin'
                          ? 'bg-blue-50 text-blue-700'
                          : user.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : user.status === 'pending'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {user.role === 'admin' ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : user.status === 'active' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock3 className="h-3 w-3" />
                      )}
                      <span>{user.role === 'admin' ? 'Owner / Admin' : user.status}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                </div>

                {!isSelf && user.role !== 'admin' && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {user.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleChangeUserStatus(user, 'active')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {user.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleChangeUserStatus(user, 'revoked')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        <span>Revoke</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
