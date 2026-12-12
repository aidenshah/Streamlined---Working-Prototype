import React, { useState, useEffect, useRef } from 'react';
import {
  ActiveModule,
  WatershedSite,
  EquipmentAndAccreditation,
  ForumPost,
  CoordinatorAnnouncement,
  SamplingStatus
} from './types.ts';
import {
  INITIAL_SITES,
  INITIAL_FORUM_POSTS,
  INITIAL_EQUIPMENT_CHECKS,
  INITIAL_ANNOUNCEMENTS,
  updateSiteStatus,
  upsertSite,
  deleteSiteById,
  sortAnnouncementsNewestFirst,
  sortForumPosts,
  sortSitesDeterministically
} from './utils/dashboardLogic.ts';
import { Header } from './components/Header.tsx';
import { VolunteerTracking } from './components/VolunteerTracking.tsx';
import { DiscussionForum } from './components/DiscussionForum.tsx';
import { DataUpload } from './components/DataUpload.tsx';
import { Chatbot } from './components/Chatbot.tsx';
import { EditableBlock } from './components/EditableBlock.tsx';
import { DeveloperToolbar } from './components/DeveloperToolbar.tsx';
import { useDeveloper } from './context/DeveloperContext.tsx';
import { ExternalLink } from 'lucide-react';

import {
  db,
  testConnection,
  ensureInitialDataSeeded,
  signOutStaffFirebase,
  handleFirestoreError,
  OperationType
} from './firebase.ts';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';

export default function App() {
  const { isDevLoggedIn } = useDeveloper();
  const [activeModule, setActiveModule] = useState<ActiveModule>('tracking');
  const [isCoordinatorMode, setIsCoordinatorMode] = useState<boolean>(false);
  const [confirmFooterReset, setConfirmFooterReset] = useState<boolean>(false);

  // LocalStorage-backed state with initial fallback
  const [sites, setSites] = useState<WatershedSite[]>(() => {
    try {
      const saved = localStorage.getItem('pwi_sites_2026');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_SITES;
  });

  const [equipmentChecks, setEquipmentChecks] = useState<EquipmentAndAccreditation[]>(() => {
    try {
      const saved = localStorage.getItem('pwi_equipment_2026');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_EQUIPMENT_CHECKS;
  });

  const [forumPosts, setForumPosts] = useState<ForumPost[]>(() => {
    try {
      const saved = localStorage.getItem('pwi_forum_2026');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_FORUM_POSTS;
  });

  const [announcements, setAnnouncements] = useState<CoordinatorAnnouncement[]>(() => {
    try {
      const saved = localStorage.getItem('pwi_announcements_2026');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_ANNOUNCEMENTS;
  });

  const [syncError, setSyncError] = useState<string | null>(null);
  const isSeededRef = useRef<boolean>(false);

  // Real-time Firestore synchronization across all devices and volunteers
  useEffect(() => {
    let active = true;
    const unsubs: Array<() => void> = [];

    testConnection();

    unsubs.push(
      onSnapshot(
        doc(db, 'config', 'seedMeta'),
        (snap) => {
          isSeededRef.current = snap.exists();
        },
        () => {
          // ignore
        }
      )
    );

    ensureInitialDataSeeded().then((seeded) => {
      if (!active) return;
      if (seeded) isSeededRef.current = true;

      unsubs.push(
        onSnapshot(
          collection(db, 'sites'),
          (snapshot) => {
            if (!snapshot.empty || isSeededRef.current) {
              const remoteSites = snapshot.docs.map((d) => d.data() as WatershedSite);
              setSites(sortSitesDeterministically(remoteSites));
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'sites');
            } catch {
              // Logged by handleFirestoreError
            }
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'equipment'),
          (snapshot) => {
            if (!snapshot.empty || isSeededRef.current) {
              const remoteEq = snapshot.docs.map((d) => d.data() as EquipmentAndAccreditation);
              setEquipmentChecks(remoteEq);
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'equipment');
            } catch {
              // Logged
            }
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'forum'),
          (snapshot) => {
            if (!snapshot.empty || isSeededRef.current) {
              const remotePosts = snapshot.docs.map((d) => d.data() as ForumPost);
              setForumPosts(sortForumPosts(remotePosts));
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'forum');
            } catch {
              // Logged
            }
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'announcements'),
          (snapshot) => {
            if (!snapshot.empty || isSeededRef.current) {
              const remoteAnn = snapshot.docs.map((d) => d.data() as CoordinatorAnnouncement);
              setAnnouncements(sortAnnouncementsNewestFirst(remoteAnn));
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'announcements');
            } catch {
              // Logged
            }
          }
        )
      );
    });

    return () => {
      active = false;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, []);

  // Save changes to localStorage as offline buffer
  useEffect(() => {
    try {
      localStorage.setItem('pwi_sites_2026', JSON.stringify(sites));
    } catch {
      // ignore
    }
  }, [sites]);

  useEffect(() => {
    try {
      localStorage.setItem('pwi_equipment_2026', JSON.stringify(equipmentChecks));
    } catch {
      // ignore
    }
  }, [equipmentChecks]);

  useEffect(() => {
    try {
      localStorage.setItem('pwi_forum_2026', JSON.stringify(forumPosts));
    } catch {
      // ignore
    }
  }, [forumPosts]);

  useEffect(() => {
    try {
      localStorage.setItem('pwi_announcements_2026', JSON.stringify(announcements));
    } catch {
      // ignore
    }
  }, [announcements]);

  const [coordinatorToken, setCoordinatorToken] = useState<string | null>(null);
  const isCoordinatorLoggedIn = Boolean(coordinatorToken);
  const canManageSites = (isCoordinatorMode && isCoordinatorLoggedIn) || isDevLoggedIn;
  const wasStaffLoggedInRef = useRef<boolean>(false);

  useEffect(() => {
    const anyStaffLoggedIn = isCoordinatorLoggedIn || isDevLoggedIn;
    if (wasStaffLoggedInRef.current && !anyStaffLoggedIn) {
      void signOutStaffFirebase();
    }
    wasStaffLoggedInRef.current = anyStaffLoggedIn;
  }, [isCoordinatorLoggedIn, isDevLoggedIn]);

  const reportSyncError = (err: unknown, operationType: OperationType, path: string) => {
    setSyncError('Could not save change to the shared cloud database. Please check your connection and try again.');
    try {
      handleFirestoreError(err, operationType, path);
    } catch {
      // Already logged in handleFirestoreError
    }
  };

  // Actions with synchronous UI updates + real-time Firestore persistence
  const handleUpdateSite = async (
    siteId: string,
    newStatus: SamplingStatus,
    sampledDate?: string | null,
    leadName?: string,
    notes?: string
  ) => {
    const safeLead = leadName !== undefined ? leadName.trim().slice(0, 120) : undefined;
    const safeNotes = notes !== undefined ? notes.slice(0, 2000) : undefined;
    const safeDate =
      typeof sampledDate === 'string' ? sampledDate.slice(0, 80) : sampledDate;
    const updatedSites = updateSiteStatus(sites, siteId, newStatus, safeDate, safeLead, safeNotes);
    setSites(updatedSites);
    const updatedTarget = updatedSites.find((s) => s.id === siteId);
    if (updatedTarget) {
      try {
        await setDoc(doc(db, 'sites', siteId), updatedTarget);
        setSyncError(null);
      } catch (err) {
        reportSyncError(err, OperationType.WRITE, `sites/${siteId}`);
      }
    }
  };

  const handleSaveSite = async (siteData: WatershedSite, originalSiteId?: string) => {
    const updatedSites = upsertSite(sites, siteData, originalSiteId);
    setSites(updatedSites);
    const normalizedId = siteData.id.trim();
    const target = updatedSites.find((s) => s.id === normalizedId);

    if (originalSiteId && originalSiteId.trim() !== normalizedId) {
      try {
        await deleteDoc(doc(db, 'sites', originalSiteId.trim()));
      } catch (err) {
        console.warn('Failed to remove previous site ID from Firestore:', err);
      }
    }

    if (target) {
      try {
        await setDoc(doc(db, 'sites', normalizedId), target);
        setSyncError(null);
      } catch (err) {
        reportSyncError(err, OperationType.WRITE, `sites/${normalizedId}`);
      }
    }
  };

  const handleDeleteSite = async (siteId: string) => {
    const updatedSites = deleteSiteById(sites, siteId);
    setSites(updatedSites);
    try {
      await deleteDoc(doc(db, 'sites', siteId));
      setSyncError(null);
    } catch (err) {
      reportSyncError(err, OperationType.DELETE, `sites/${siteId}`);
    }
  };

  const handleUpdateEquipment = async (id: string, newStatus: EquipmentAndAccreditation['status']) => {
    const updated = equipmentChecks.map((item) =>
      item.id === id ? { ...item, status: newStatus } : item
    );
    setEquipmentChecks(updated);
    const target = updated.find((it) => it.id === id);
    if (target) {
      try {
        await setDoc(doc(db, 'equipment', id), target);
        setSyncError(null);
      } catch (err) {
        reportSyncError(err, OperationType.WRITE, `equipment/${id}`);
      }
    }
  };

  const handleSaveEquipmentCheck = async (updatedItem: EquipmentAndAccreditation) => {
    setEquipmentChecks((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
    try {
      await setDoc(doc(db, 'equipment', updatedItem.id), updatedItem);
      setSyncError(null);
    } catch (err) {
      reportSyncError(err, OperationType.WRITE, `equipment/${updatedItem.id}`);
    }
  };

  const handleAddEquipmentCheck = async (newCheck: EquipmentAndAccreditation) => {
    setEquipmentChecks((prev) => [newCheck, ...prev]);
    try {
      await setDoc(doc(db, 'equipment', newCheck.id), newCheck);
      setSyncError(null);
    } catch (err) {
      reportSyncError(err, OperationType.WRITE, `equipment/${newCheck.id}`);
    }
  };

  const handleUpdateForumPosts = async (updatedPosts: ForumPost[]) => {
    const previousById = new Map(forumPosts.map((p) => [p.id, p]));
    const newIdSet = new Set(updatedPosts.map((p) => p.id));

    for (const p of forumPosts) {
      if (!newIdSet.has(p.id)) {
        try {
          await deleteDoc(doc(db, 'forum', p.id));
        } catch (err) {
          reportSyncError(err, OperationType.DELETE, `forum/${p.id}`);
        }
      }
    }

    setForumPosts(sortForumPosts(updatedPosts));

    try {
      for (const p of updatedPosts) {
        const prev = previousById.get(p.id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify(p)) {
          await setDoc(doc(db, 'forum', p.id), p);
        }
      }
      setSyncError(null);
    } catch (err) {
      reportSyncError(err, OperationType.WRITE, 'forum');
    }
  };

  const handleAddAnnouncement = async (ann: CoordinatorAnnouncement) => {
    setAnnouncements((prev) => sortAnnouncementsNewestFirst([ann, ...prev]));
    try {
      await setDoc(doc(db, 'announcements', ann.id), ann);
      setSyncError(null);
    } catch (err) {
      reportSyncError(err, OperationType.WRITE, `announcements/${ann.id}`);
    }
  };

  const [showFooterDetails, setShowFooterDetails] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5FAFE] text-[#0A1118] flex flex-col font-sans selection:bg-[#9ACDED]/50 selection:text-[#083D63]">
      {/* Top Header & Navigation */}
      <Header
        activeModule={activeModule}
        setActiveModule={setActiveModule}
        isCoordinatorMode={isCoordinatorMode && isCoordinatorLoggedIn}
        setIsCoordinatorMode={(val) => {
          if (val && !isCoordinatorLoggedIn) {
            setIsCoordinatorMode(false);
          } else {
            setIsCoordinatorMode(val);
          }
        }}
        isCoordinatorLoggedIn={isCoordinatorLoggedIn}
        onCoordinatorLoginSuccess={(token) => {
          setCoordinatorToken(token);
          setIsCoordinatorMode(true);
        }}
        onCoordinatorLogout={() => {
          setCoordinatorToken(null);
          setIsCoordinatorMode(false);
        }}
        announcements={announcements}
        onAddAnnouncement={handleAddAnnouncement}
      />

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {syncError && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-center justify-between gap-3"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-bold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {activeModule === 'tracking' && (
          <VolunteerTracking
            sites={sites}
            equipmentChecks={equipmentChecks}
            isCoordinatorMode={isCoordinatorMode && isCoordinatorLoggedIn}
            canManageSites={canManageSites}
            onUpdateSite={handleUpdateSite}
            onSaveSite={handleSaveSite}
            onDeleteSite={handleDeleteSite}
            onUpdateEquipment={handleUpdateEquipment}
            onSaveEquipmentCheck={handleSaveEquipmentCheck}
            onAddEquipmentCheck={handleAddEquipmentCheck}
          />
        )}

        {activeModule === 'forum' && (
          <DiscussionForum
            posts={forumPosts}
            isCoordinatorMode={isCoordinatorMode && isCoordinatorLoggedIn}
            onUpdatePosts={handleUpdateForumPosts}
          />
        )}

        {activeModule === 'upload' && <DataUpload />}

        {activeModule === 'chatbot' && <Chatbot />}
      </main>

      {/* Clean, Easy-to-Read Footer */}
      <footer className="bg-[#0A1118] text-slate-200 text-sm mt-10 border-t-2 border-[#1077BF] pb-14 sm:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <EditableBlock
                blockKey="footer_org_name"
                defaultText="The Watershed Institute · StreamWatch"
                className="font-bold text-white text-base"
              />
              <p className="text-sm text-[#9ACDED] mt-1 tabular-nums">
                Need help? Contact{' '}
                <strong className="text-white">
                  <EditableBlock blockKey="footer_coordinator_name" defaultText="Jian Smith" />
                </strong>{' '}
                ·{' '}
                <a href="mailto:jsmith@thewatershed.org" className="underline hover:text-white">
                  jsmith@thewatershed.org
                </a>{' '}
                · (609) 737-3735
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowFooterDetails(!showFooterDetails)}
                aria-expanded={showFooterDetails}
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/15 transition-colors whitespace-nowrap"
              >
                {showFooterDetails ? 'Hide Program Info' : 'Program Info'}
              </button>
              <a
                href="https://thewatershed.org"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-[#1077BF] hover:bg-[#0B5990] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Website</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          {showFooterDetails && (
            <div className="pt-4 border-t border-white/15 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-300">
              <div className="space-y-1">
                <EditableBlock
                  as="p"
                  blockKey="footer_mission"
                  defaultText="Keeping central New Jersey water clean, safe, and healthy since 1949."
                  className="text-slate-200 block"
                />
                <EditableBlock
                  blockKey="footer_address"
                  defaultText="31 Titus Mill Road, Pennington, NJ 08534"
                  className="text-[#9ACDED]"
                />
              </div>
              <div className="space-y-2 md:text-right">
                <EditableBlock
                  as="p"
                  blockKey="footer_safety_rule"
                  defaultText='"No sample is worth an injury." Cancel if water is unsafe and contact Jian.'
                  className="text-[#6FC934] font-medium block"
                />
                <div className="flex md:justify-end items-center gap-4 text-xs text-slate-400">
                  <EditableBlock
                    blockKey="footer_copyright"
                    defaultText="© 2026 The Watershed Institute · StreamWatch"
                  />
                  {canManageSites && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirmFooterReset) {
                          setConfirmFooterReset(true);
                          return;
                        }
                        localStorage.removeItem('pwi_sites_2026');
                        localStorage.removeItem('pwi_equipment_2026');
                        localStorage.removeItem('pwi_forum_2026');
                        localStorage.removeItem('pwi_announcements_2026');
                        setSites(INITIAL_SITES);
                        setEquipmentChecks(INITIAL_EQUIPMENT_CHECKS);
                        setForumPosts(INITIAL_FORUM_POSTS);
                        setAnnouncements(INITIAL_ANNOUNCEMENTS);
                        setConfirmFooterReset(false);
                      }}
                      onBlur={() => setConfirmFooterReset(false)}
                      className="underline hover:text-white"
                    >
                      {confirmFooterReset ? 'Click Again to Confirm Reset' : 'Reset Local Starter Data'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </footer>

      {/* Floating Developer Toolbar (Active only when Developer is logged in) */}
      <DeveloperToolbar />
    </div>
  );
}
