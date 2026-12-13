import React, { useState } from 'react';
import { useDeveloper } from '../context/DeveloperContext.tsx';
import { CONTENT_BLOCK_METADATA } from '../utils/defaultContent.ts';
import {
  Code2,
  Sliders,
  Check,
  RotateCcw,
  LogOut,
  Search,
  X,
  Layers,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';

export const DeveloperToolbar: React.FC = () => {
  const {
    isDevLoggedIn,
    isDevEditingEnabled,
    toggleDevEditing,
    logoutDeveloper,
    siteContent,
    updateContentBlock,
    resetAllContentToDefault,
    isContentManagerOpen,
    openContentManager,
    closeContentManager,
  } = useDeveloper();

  const [searchFilter, setSearchFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [pendingValues, setPendingValues] = useState<Record<string, string>>({});
  const [saveSuccessMap, setSaveSuccessMap] = useState<Record<string, boolean>>({});
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  if (!isDevLoggedIn) return null;

  const categories = [
    'All',
    'Header & Global',
    'Volunteer Tracking',
    'Discussion Forum',
    'Data Upload',
    'Chatbot',
    'Footer'
  ];

  const filteredBlocks = CONTENT_BLOCK_METADATA.filter((block) => {
    const matchesCat = selectedCategory === 'All' || block.category === selectedCategory;
    const matchesSearch =
      !searchFilter.trim() ||
      block.label.toLowerCase().includes(searchFilter.toLowerCase()) ||
      block.key.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (siteContent[block.key] || '').toLowerCase().includes(searchFilter.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleFieldChange = (key: string, value: string) => {
    setPendingValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveField = async (key: string) => {
    const value = pendingValues[key] !== undefined ? pendingValues[key] : siteContent[key];
    await updateContentBlock(key, value);
    setSaveSuccessMap((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setSaveSuccessMap((prev) => ({ ...prev, [key]: false }));
    }, 2500);
  };

  const handleResetAll = () => {
    setShowResetConfirmModal(true);
  };

  const handleConfirmResetAll = async () => {
    setIsResetting(true);
    try {
      await resetAllContentToDefault();
      setPendingValues({});
      setShowResetConfirmModal(false);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <>
      {/* 1. DOCKED DEVELOPER BAR (NON-INTRUSIVE BOTTOM BAR) */}
      <aside aria-label="Developer Mode Controls" className="fixed bottom-0 inset-x-0 z-40 bg-[#0A1118]/95 text-white border-t-2 border-[#1077BF] shadow-2xl backdrop-blur-md px-3 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Status info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <Code2 className="w-4 h-4 text-[#6FC934] shrink-0" />
              <span className="text-xs font-bold tracking-tight text-white truncate">
                Developer Mode Active
              </span>
              <span className="text-[11px] text-[#9ACDED]/85 hidden sm:inline">
                • Live Cloud Firestore CMS
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            {/* Toggle inline editing on/off */}
            <button
              type="button"
              onClick={toggleDevEditing}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                isDevEditingEnabled
                  ? 'bg-[#6FC934] hover:bg-[#5FB527] text-[#0A1118] shadow-xs'
                  : 'bg-white/10 hover:bg-white/15 text-slate-300 border border-white/15'
              }`}
              title="Toggle inline hover & click editing directly on website blocks"
            >
              {isDevEditingEnabled ? (
                <>
                  <ToggleRight className="w-4 h-4 text-[#0A1118]" />
                  <span>Inline Editing: ON</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-slate-400" />
                  <span>Inline Editing: OFF</span>
                </>
              )}
            </button>

            {/* Open full Content & Protocol Manager */}
            <button
              type="button"
              onClick={openContentManager}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1077BF] hover:bg-[#0B5990] text-white font-semibold border border-[#9ACDED]/40 transition-colors shadow-2xs whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-[#9ACDED]" />
              <span>Protocol & Text CMS</span>
            </button>

            {/* Reset all button */}
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white border border-white/15 text-xs transition-colors whitespace-nowrap"
              title="Reset all customized blocks back to 2026 season defaults"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden md:inline">Reset Defaults</span>
            </button>

            {/* Logout Developer */}
            <button
              type="button"
              onClick={logoutDeveloper}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-900/60 text-xs font-medium transition-colors whitespace-nowrap"
              title="Exit Developer Mode"
            >
              <LogOut className="w-3 h-3" />
              <span>Exit Dev Mode</span>
            </button>
          </div>
        </div>
      </aside>

      {/* 2. FULL PROTOCOL & CONTENT CMS MODAL */}
      {isContentManagerOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1118]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full h-[90vh] flex flex-col border border-[#9ACDED] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-[#0A1118] text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0 border-b border-[#1077BF]/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1077BF] flex items-center justify-center text-white shadow-xs">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span>Developer Protocol & Text CMS</span>
                    <span className="text-xs bg-[#6FC934]/20 text-[#6FC934] border border-[#6FC934]/40 px-2 py-0.5 rounded font-mono font-normal">
                      live firestore sync
                    </span>
                  </h3>
                  <p className="text-xs text-[#9ACDED]/85">
                    Edit titles, descriptions, protocols, holding times, and lab instructions across all dashboard blocks.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeContentManager}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 bg-[#EDF7FD] border-b border-[#9ACDED]/70 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#1077BF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search blocks by heading, protocol, or key..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#9ACDED] rounded-lg text-xs focus:ring-2 focus:ring-[#1077BF] text-[#0A1118] placeholder:text-slate-400"
                />
              </div>

              {/* Category Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#1077BF] text-white shadow-2xs'
                        : 'bg-white text-[#083D63] hover:bg-[#F5FAFE] border border-[#9ACDED]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Block List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F5FAFE]">
              {filteredBlocks.length === 0 ? (
                <div className="text-center py-12 text-slate-500 space-y-2">
                  <Search className="w-8 h-8 mx-auto text-[#1077BF]" />
                  <p className="text-sm font-semibold text-[#0A1118]">No content blocks match your search query.</p>
                </div>
              ) : (
                filteredBlocks.map((block) => {
                  const currentValue =
                    pendingValues[block.key] !== undefined
                      ? pendingValues[block.key]
                      : siteContent[block.key] || '';
                  const hasUnsavedChanges =
                    pendingValues[block.key] !== undefined &&
                    pendingValues[block.key] !== siteContent[block.key];
                  const isSaved = saveSuccessMap[block.key];

                  return (
                    <div
                      key={block.key}
                      className="bg-white rounded-xl border border-[#9ACDED]/65 p-4 shadow-2xs space-y-2.5 transition-all hover:border-[#1077BF]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-[#0A1118]">{block.label}</h4>
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#EDF7FD] text-[#083D63] border border-[#9ACDED]">
                              {block.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{block.description}</p>
                          <span className="text-[10px] text-slate-400 font-mono">key: {block.key}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isSaved && (
                            <span className="text-xs font-bold text-[#2C5E0C] flex items-center gap-1 bg-[#EEF9E5] px-2.5 py-1 rounded-lg border border-[#6FC934] animate-in fade-in">
                              <Check className="w-3.5 h-3.5 text-[#428915]" />
                              <span>Live Synced</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSaveField(block.key)}
                            disabled={!hasUnsavedChanges}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-2xs transition-all whitespace-nowrap ${
                              hasUnsavedChanges
                                ? 'bg-[#1077BF] hover:bg-[#0B5990] text-white'
                                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save Block</span>
                          </button>
                        </div>
                      </div>

                      {block.isMultiline || currentValue.length > 80 ? (
                        <textarea
                          rows={3}
                          value={currentValue}
                          onChange={(e) => handleFieldChange(block.key, e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs leading-relaxed focus:ring-2 focus:ring-[#1077BF] font-sans bg-[#F5FAFE]/50"
                        />
                      ) : (
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => handleFieldChange(block.key, e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#1077BF] font-sans bg-[#F5FAFE]/50"
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-[#EDF7FD] px-6 py-3 border-t border-[#9ACDED]/70 flex items-center justify-between text-xs text-[#083D63] shrink-0">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1077BF]" />
                <span>All changes persist immediately to Firestore collection <code>/config/siteContent</code>.</span>
              </span>
              <button
                type="button"
                onClick={closeContentManager}
                className="px-4 py-1.5 bg-[#0A1118] hover:bg-[#083D63] text-white rounded-lg font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 3. IN-APP RESET DEFAULTS CONFIRMATION MODAL */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-[#0A1118]/75 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0A1118]">Reset All Content Blocks?</h3>
                <p className="text-sm text-slate-600 mt-1">
                  This will reset all website blocks, headings, protocols, and text back to official 2026 Season defaults across the shared cloud database.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetConfirmModal(false)}
                className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResetting}
                onClick={() => void handleConfirmResetAll()}
                className="min-h-[44px] px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold disabled:opacity-60"
              >
                {isResetting ? 'Resetting...' : 'Reset to Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
