import React, { useState } from 'react';
import { useDeveloper } from '../context/DeveloperContext.tsx';
import { CONTENT_BLOCK_METADATA, DEFAULT_SITE_CONTENT } from '../utils/defaultContent.ts';
import { Edit3, Check, X, RotateCcw, Sparkles } from 'lucide-react';

interface EditableBlockProps {
  blockKey: string;
  defaultText?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  className?: string;
  children?: React.ReactNode;
}

export const EditableBlock: React.FC<EditableBlockProps> = ({
  blockKey,
  defaultText = '',
  as = 'span',
  className = '',
  children,
}) => {
  const { isDevLoggedIn, isDevEditingEnabled, getText, updateContentBlock } = useDeveloper();
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const currentText = getText(blockKey, defaultText);
  const meta = CONTENT_BLOCK_METADATA.find((m) => m.key === blockKey);
  const label = meta?.label || blockKey;
  const isMultiline = meta?.isMultiline || currentText.length > 80;

  const handleOpenEdit = (e: React.MouseEvent) => {
    if (!isDevLoggedIn || !isDevEditingEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    setDraftText(currentText);
    setIsEditingModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateContentBlock(blockKey, draftText);
    setIsSaving(false);
    setIsEditingModalOpen(false);
  };

  const handleReset = async () => {
    const originalDefault = DEFAULT_SITE_CONTENT[blockKey] || defaultText;
    setDraftText(originalDefault);
    setIsSaving(true);
    await updateContentBlock(blockKey, originalDefault);
    setIsSaving(false);
    setIsEditingModalOpen(false);
  };

  const Component = as as any;

  // Normal view for volunteers or when developer editing is toggled off
  if (!isDevLoggedIn || !isDevEditingEnabled) {
    return <Component className={className}>{children || currentText}</Component>;
  }

  // Developer view with direct click-to-edit affordance
  return (
    <>
      <Component
        onClick={handleOpenEdit}
        title={`Developer Mode: Click to edit block "${label}"`}
        className={`group/edit relative cursor-pointer outline-dashed outline-1 outline-[#1077BF]/75 hover:outline-2 hover:outline-[#1077BF] hover:bg-[#EDF7FD]/70 rounded transition-all duration-150 ${className}`}
      >
        {children || currentText}
        <span className="inline-flex items-center gap-1 opacity-0 group-hover/edit:opacity-100 ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#1077BF] text-white shadow-xs pointer-events-none align-middle transform -translate-y-0.5">
          <Edit3 className="w-2.5 h-2.5" />
          <span>Edit</span>
        </span>
      </Component>

      {/* IN-PLACE BLOCK EDIT MODAL */}
      {isEditingModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1118]/70 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#9ACDED] space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#EDF7FD] text-[#1077BF] border border-[#9ACDED] flex items-center justify-center">
                  <Edit3 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0A1118] flex items-center gap-1.5">
                    <span>Edit Block:</span>
                    <span className="text-[#1077BF]">{label}</span>
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">key: {blockKey}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                className="text-slate-400 hover:text-[#0A1118] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#083D63] mb-1">
                  Block Text Content (Updates live across all devices)
                </label>
                {isMultiline ? (
                  <textarea
                    rows={4}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs leading-relaxed focus:ring-2 focus:ring-[#1077BF] font-sans"
                    placeholder="Enter revised text..."
                  />
                ) : (
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#1077BF] font-sans"
                    placeholder="Enter revised text..."
                  />
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-[#EDF7FD] border border-[#9ACDED] text-[11px] text-[#083D63] flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1077BF] shrink-0 mt-0.5" />
                <span>
                  Saving updates Firestore database in real time. All volunteers and coordinators will see this revised protocol or heading immediately.
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors"
                  title="Reset this specific field back to initial 2026 season default"
                >
                  <RotateCcw className="w-3 h-3 text-slate-500" />
                  <span>Reset Field to Default</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1077BF] hover:bg-[#0B5990] text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save & Publish Live'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
