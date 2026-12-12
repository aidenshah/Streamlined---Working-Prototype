import React, { createContext, useContext, useState, useEffect } from 'react';
import { SiteContentBlocks } from '../types.ts';
import { DEFAULT_SITE_CONTENT } from '../utils/defaultContent.ts';
import {
  db,
  auth,
  handleFirestoreError,
  OperationType,
  isUserAuthorizedStaff,
  ensureInitialDataSeeded,
  signInStaffWithGoogle,
} from '../firebase.ts';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';

interface AuthActionResult {
  ok: boolean;
  needsSetup?: boolean;
  needsGoogleAuth?: boolean;
  pendingToken?: string;
  error?: string;
}

interface DeveloperContextType {
  isDevLoggedIn: boolean;
  devToken: string | null;
  developerName: string;
  isDevEditingEnabled: boolean;
  siteContent: SiteContentBlocks;
  isContentManagerOpen: boolean;
  activeEditingKey: string | null;
  loginDeveloper: (password: string) => Promise<AuthActionResult>;
  setupDeveloperPassword: (password: string) => Promise<AuthActionResult>;
  completeDeveloperGoogleAuth: (pendingToken: string) => Promise<AuthActionResult>;
  logoutDeveloper: () => void;
  toggleDevEditing: () => void;
  setIsDevEditingEnabled: (enabled: boolean) => void;
  updateContentBlock: (key: string, value: string) => Promise<void>;
  resetAllContentToDefault: () => Promise<void>;
  openContentManager: () => void;
  closeContentManager: () => void;
  setActiveEditingKey: (key: string | null) => void;
  getText: (key: string, fallback?: string) => string;
}

const DeveloperContext = createContext<DeveloperContextType | undefined>(undefined);

async function ensureSiteContentInitialized(): Promise<void> {
  try {
    const staffReady = await isUserAuthorizedStaff(auth.currentUser);
    if (!staffReady) return;
    const ref = doc(db, 'config', 'siteContent');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: 'siteContent',
        blocks: DEFAULT_SITE_CONTENT,
        updatedAt: new Date().toISOString(),
        updatedBy: auth.currentUser?.email || 'StreamWatch Staff Initializer',
      });
    }
  } catch {
    // Ignore initialization errors
  }
}

export const DeveloperProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [devToken, setDevToken] = useState<string | null>(null);
  const isDevLoggedIn = Boolean(devToken);
  const [developerName, setDeveloperName] = useState<string>('Watershed Systems Developer');
  const [isDevEditingEnabled, setIsDevEditingEnabled] = useState<boolean>(false);

  const [siteContent, setSiteContent] = useState<SiteContentBlocks>(() => {
    try {
      const saved = localStorage.getItem('pwi_site_content');
      if (saved) return { ...DEFAULT_SITE_CONTENT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_SITE_CONTENT;
  });

  const [isContentManagerOpen, setIsContentManagerOpen] = useState(false);
  const [activeEditingKey, setActiveEditingKey] = useState<string | null>(null);

  // Sync content locally as offline cache
  useEffect(() => {
    try {
      localStorage.setItem('pwi_site_content', JSON.stringify(siteContent));
    } catch {
      // ignore
    }
  }, [siteContent]);

  // Real-time Firestore synchronization for site content & protocol blocks
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'config', 'siteContent'),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data && data.blocks) {
            setSiteContent({ ...DEFAULT_SITE_CONTENT, ...data.blocks });
          }
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'config/siteContent');
        } catch {
          // Logged to console
        }
      }
    );

    return () => unsub();
  }, []);

  const activateDeveloperSession = async (token: string) => {
    setDevToken(token);
    setIsDevEditingEnabled(true);
    setDeveloperName(auth.currentUser?.email || 'Lead Systems Developer');
    await ensureInitialDataSeeded();
    await ensureSiteContentInitialized();
  };

  const loginDeveloper = async (inputPasscode: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'developer', password: inputPasscode }),
      });
      const data = (await res.json()) as { token?: string; error?: string; needsSetup?: boolean };
      if (!res.ok || !data.token) {
        return {
          ok: false,
          needsSetup: Boolean(data.needsSetup),
          error: data.error || 'Incorrect developer password.',
        };
      }

      const staffAuthorized = await isUserAuthorizedStaff(auth.currentUser);
      if (!staffAuthorized) {
        return {
          ok: false,
          needsGoogleAuth: true,
          pendingToken: data.token,
        };
      }

      await activateDeveloperSession(data.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server. Please try again.' };
    }
  };

  const setupDeveloperPassword = async (password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'developer', password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        return {
          ok: false,
          error: data.error || 'Could not save developer password.',
        };
      }

      const staffAuthorized = await isUserAuthorizedStaff(auth.currentUser);
      if (!staffAuthorized) {
        return {
          ok: false,
          needsGoogleAuth: true,
          pendingToken: data.token,
        };
      }

      await activateDeveloperSession(data.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server. Please try again.' };
    }
  };

  const completeDeveloperGoogleAuth = async (pendingToken: string): Promise<AuthActionResult> => {
    const googleRes = await signInStaffWithGoogle();
    if (!googleRes.ok) {
      return {
        ok: false,
        needsGoogleAuth: true,
        pendingToken,
        error: googleRes.error,
      };
    }
    await activateDeveloperSession(pendingToken);
    return { ok: true };
  };

  const logoutDeveloper = () => {
    setDevToken(null);
    setIsDevEditingEnabled(false);
    setActiveEditingKey(null);
    setIsContentManagerOpen(false);
  };

  const toggleDevEditing = () => {
    if (!isDevLoggedIn) return;
    setIsDevEditingEnabled((prev) => !prev);
  };

  const updateContentBlock = async (key: string, value: string) => {
    const updated = { ...siteContent, [key]: value };
    setSiteContent(updated);

    try {
      await setDoc(doc(db, 'config', 'siteContent'), {
        id: 'siteContent',
        blocks: updated,
        updatedAt: new Date().toISOString(),
        updatedBy: developerName.slice(0, 120),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/siteContent');
    }
  };

  const resetAllContentToDefault = async () => {
    setSiteContent(DEFAULT_SITE_CONTENT);
    try {
      await setDoc(doc(db, 'config', 'siteContent'), {
        id: 'siteContent',
        blocks: DEFAULT_SITE_CONTENT,
        updatedAt: new Date().toISOString(),
        updatedBy: `${developerName} (Reset defaults)`.slice(0, 120),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/siteContent');
    }
  };

  const getText = (key: string, fallback?: string): string => {
    return siteContent[key] || fallback || DEFAULT_SITE_CONTENT[key] || '';
  };

  return (
    <DeveloperContext.Provider
      value={{
        isDevLoggedIn,
        devToken,
        developerName,
        isDevEditingEnabled,
        siteContent,
        isContentManagerOpen,
        activeEditingKey,
        loginDeveloper,
        setupDeveloperPassword,
        completeDeveloperGoogleAuth,
        logoutDeveloper,
        toggleDevEditing,
        setIsDevEditingEnabled,
        updateContentBlock,
        resetAllContentToDefault,
        openContentManager: () => setIsContentManagerOpen(true),
        closeContentManager: () => setIsContentManagerOpen(false),
        setActiveEditingKey,
        getText,
      }}
    >
      {children}
    </DeveloperContext.Provider>
  );
};

export const useDeveloper = () => {
  const context = useContext(DeveloperContext);
  if (!context) {
    throw new Error('useDeveloper must be used within a DeveloperProvider');
  }
  return context;
};
