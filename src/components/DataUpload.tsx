import React, { useState } from 'react';
import {
  FileText,
  Download,
  Mail,
  ExternalLink,
  CheckCircle2,
  Building2,
  Eye,
  X,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { EditableBlock } from './EditableBlock.tsx';

export const DataUpload: React.FC = () => {
  const catPdfFormUrl = '/assets/aistudio/WQ-Monitoring-Data-Sheet.-StreamWatch-Multi-Site-Meter-2023_Digital-FORM_722a81a2.pdf';

  // BAT Official Form Assets
  const batMacroDataSheetUrl = '/assets/aistudio/StreamWatch-Habitat-and-Macro-Data-Sheet-no-EPA-RBP_5cc19aa1.pdf';
  const batHighGradientRbpUrl = '/assets/aistudio/EPA-Rapid-HIGH-GRADIENT-Habitat-Assessment_4f619777.pdf';
  const batLowGradientRbpUrl = '/assets/aistudio/EPA-Rapid-LOW-GRADIENT-Habitat-Assessment_e7d88ed1.pdf';

  const [selectedTeam, setSelectedTeam] = useState<'all' | 'bact' | 'cat' | 'bat'>('all');
  const [selectedBatSheet, setSelectedBatSheet] = useState<'macro' | 'high' | 'low'>('macro');

  // Collapsible disclosure sections (closed by default to keep front page simple)
  const [showLabInfo, setShowLabInfo] = useState(false);
  const [showBactRules, setShowBactRules] = useState(false);
  const [showCatDetails, setShowCatDetails] = useState(false);
  const [showBatChecklist, setShowBatChecklist] = useState(false);

  const [previewPdf, setPreviewPdf] = useState<{ url: string; title: string } | null>(null);
  const [downloadSuccessMap, setDownloadSuccessMap] = useState<Record<string, boolean>>({});

  /**
   * Robust download function that fetches the PDF as a Blob to guarantee reliable
   * downloads even inside iframes or strict sandbox environments where simple anchor tags fail.
   */
  const handleDownloadPdf = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch file');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000);

      setDownloadSuccessMap((prev) => ({ ...prev, [filename]: true }));
      setTimeout(() => {
        setDownloadSuccessMap((prev) => ({ ...prev, [filename]: false }));
      }, 3000);
    } catch (err) {
      console.warn('Direct blob download failed, falling back to window.open', err);
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const batSheets = {
    macro: {
      url: batMacroDataSheetUrl,
      filename: 'StreamWatch-Habitat-and-Macro-Data-Sheet.pdf',
      title: 'Habitat & Macro Data Sheet',
    },
    high: {
      url: batHighGradientRbpUrl,
      filename: 'EPA-Rapid-HIGH-GRADIENT-Habitat-Assessment.pdf',
      title: 'EPA High Gradient Assessment',
    },
    low: {
      url: batLowGradientRbpUrl,
      filename: 'EPA-Rapid-LOW-GRADIENT-Habitat-Assessment.pdf',
      title: 'EPA Low Gradient Assessment',
    },
  };

  const activeBatSheet = batSheets[selectedBatSheet];

  return (
    <div className="space-y-5">
      {/* Simple Top Header + Team Selector */}
      <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <EditableBlock
            blockKey="upload_title"
            as="h2"
            className="text-2xl sm:text-3xl font-extrabold text-[#0A1118]"
            defaultText="Submit Field Data"
          />
          <EditableBlock
            blockKey="upload_subtitle"
            as="p"
            className="text-base text-slate-600 mt-1 leading-relaxed"
            defaultText="Pick your team below to open the online form or download field sheets."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-1">
          <div>
            <label
              htmlFor="upload-team-select"
              className="block text-sm font-bold text-[#083D63] mb-1.5"
            >
              Choose Your Team
            </label>
            <select
              id="upload-team-select"
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value as 'all' | 'bact' | 'cat' | 'bat')}
              className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-[#EDF7FD] border-2 border-[#1077BF]/50 rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF]"
            >
              <option value="all">All Teams</option>
              <option value="bact">Bacterial Team (BACT)</option>
              <option value="cat">Chemical Team (CAT)</option>
              <option value="bat">Biological Team (BAT)</option>
            </select>
          </div>

          <button
            type="button"
            aria-expanded={showLabInfo}
            onClick={() => setShowLabInfo((prev) => !prev)}
            className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-white hover:bg-[#EDF7FD] border border-[#9ACDED] text-[#083D63] text-base font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Building2 className="w-5 h-5 text-[#1077BF] shrink-0" />
            <span>{showLabInfo ? 'Hide Lab Address & Hours' : 'Lab Address & Hours'}</span>
            {showLabInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Collapsible Lab Drop-Off Details */}
        {showLabInfo && (
          <div className="bg-[#EDF7FD] rounded-xl border border-[#9ACDED] p-4 sm:p-5 text-base text-[#0A1118] space-y-3">
            <h3 className="font-bold text-lg text-[#083D63]">
              <EditableBlock
                blockKey="upload_lab_heading"
                defaultText="Watershed Center Lab Drop-Off"
              />
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm sm:text-base leading-relaxed">
              <div>
                <strong className="block text-[#083D63] mb-0.5">Address:</strong>
                <EditableBlock
                  blockKey="upload_lab_location"
                  defaultText="31 Titus Mill Rd, Pennington, NJ 08534 (Side lab entrance by the pond)."
                />
              </div>
              <div>
                <strong className="block text-[#083D63] mb-0.5">Hours:</strong>
                <EditableBlock
                  blockKey="upload_lab_hours"
                  defaultText="Mon – Fri: 9:00 AM – 5:00 PM · Sunday BACT Coolers: 8:00 AM – 1:00 PM."
                />
              </div>
              <div>
                <strong className="block text-[#083D63] mb-0.5">Coordinator:</strong>
                <EditableBlock
                  blockKey="upload_coordinator_contact"
                  defaultText="Jian Smith · jsmith@thewatershed.org · (609) 737-3735"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Team Cards Grid */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          selectedTeam === 'all' ? 'lg:grid-cols-3' : 'max-w-2xl'
        }`}
      >
        {/* TEAM 1: BACTERIAL ACTION TEAM (BACT) */}
        {(selectedTeam === 'all' || selectedTeam === 'bact') && (
          <div className="bg-white rounded-2xl border-2 border-[#6FC934]/75 p-5 sm:p-6 shadow-2xs flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <EditableBlock
                blockKey="upload_bact_title"
                as="h3"
                className="text-xl font-bold text-[#0A1118]"
                defaultText="Bacterial Team (BACT)"
              />
              <EditableBlock
                blockKey="upload_bact_desc"
                as="p"
                className="text-base text-slate-700 leading-relaxed"
                defaultText="Summer Sunday sampling. Submit observations online the same day."
              />

              {showBactRules && (
                <div className="bg-[#EEF9E5]/85 border border-[#6FC934]/60 rounded-xl p-4 space-y-2 text-sm sm:text-base text-[#0A1118]">
                  <EditableBlock
                    blockKey="upload_bact_rules_heading"
                    as="span"
                    className="font-bold text-[#2C5E0C] block"
                    defaultText="Lab Drop-Off Rules:"
                  />
                  <ul className="space-y-2 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#428915] shrink-0 mt-0.5" />
                      <EditableBlock
                        blockKey="upload_bact_rule1"
                        defaultText="Submit the online form on the same Sunday."
                      />
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#428915] shrink-0 mt-0.5" />
                      <EditableBlock
                        blockKey="upload_bact_rule2"
                        defaultText="Bring chilled bottle on ice to the lab by 1:00 PM."
                      />
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#428915] shrink-0 mt-0.5" />
                      <EditableBlock
                        blockKey="upload_bact_rule3"
                        defaultText="Drop off within 5 hours of collection."
                      />
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <a
                href="https://arcg.is/0nvaja"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] flex items-center justify-center text-center leading-snug gap-2 px-4 py-3 rounded-xl text-white bg-[#428915] hover:bg-[#2C5E0C] font-bold text-base shadow-sm transition-colors"
              >
                <EditableBlock
                  blockKey="upload_bact_button_text"
                  defaultText="Open Online Form"
                />
                <ExternalLink className="w-5 h-5 shrink-0" />
              </a>

              <button
                type="button"
                aria-expanded={showBactRules}
                onClick={() => setShowBactRules((prev) => !prev)}
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF9E5] hover:bg-[#DFF3CF] border border-[#6FC934]/70 text-[#2C5E0C] font-bold text-base transition-colors"
              >
                <span>{showBactRules ? 'Hide Drop-Off Rules' : 'Drop-Off Rules'}</span>
                {showBactRules ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* TEAM 2: CHEMICAL ACTION TEAM (CAT) */}
        {(selectedTeam === 'all' || selectedTeam === 'cat') && (
          <div className="bg-white rounded-2xl border-2 border-[#9ACDED] p-5 sm:p-6 shadow-2xs flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <EditableBlock
                blockKey="upload_cat_title"
                as="h3"
                className="text-xl font-bold text-[#0A1118]"
                defaultText="Chemical Team (CAT)"
              />
              <EditableBlock
                blockKey="upload_cat_desc"
                as="p"
                className="text-base text-slate-700 leading-relaxed"
                defaultText="Monthly testing. Email your PDF sheet or drop off paper sheets at the lab."
              />

              {showCatDetails && (
                <div className="space-y-3 pt-1">
                  <div className="bg-[#EDF7FD] border border-[#9ACDED] rounded-xl p-4 space-y-1.5 text-sm sm:text-base text-[#0A1118]">
                    <EditableBlock
                      blockKey="upload_cat_subteam_a_title"
                      as="span"
                      className="block font-bold text-[#083D63]"
                      defaultText="Wet Chemistry Team"
                    />
                    <EditableBlock
                      blockKey="upload_cat_subteam_a_desc"
                      as="p"
                      defaultText="Fill out the PDF sheet and email it to Jian within 24 hours."
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPdf({
                          url: catPdfFormUrl,
                          title: 'StreamWatch CAT Field Sheet',
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] bg-white hover:bg-[#F5FAFE] text-[#083D63] border border-[#9ACDED] rounded-xl text-sm font-bold"
                    >
                      <Eye className="w-4 h-4 text-[#1077BF]" />
                      <span>View &amp; Print Sheet</span>
                    </button>
                  </div>

                  <div className="bg-[#F5FAFE] border border-slate-200 rounded-xl p-4 space-y-1.5 text-sm sm:text-base text-slate-800">
                    <EditableBlock
                      blockKey="upload_cat_subteam_b_title"
                      as="span"
                      className="block font-bold text-[#0A1118]"
                      defaultText="Hanna Meter Team"
                    />
                    <EditableBlock
                      blockKey="upload_cat_subteam_b_desc"
                      as="p"
                      defaultText="Drop off paper sheets and sample bottles at the Watershed Center."
                    />
                    <p className="text-sm text-slate-600 tabular-nums pt-1">
                      <EditableBlock
                        blockKey="upload_cat_meter_deadlines"
                        defaultText="Meter returns: Mar 16, Jun 22, Sep 21, Dec 21."
                      />
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <a
                href={catPdfFormUrl}
                download="WQ-Monitoring-Data-Sheet-StreamWatch-2023.pdf"
                onClick={(e) => {
                  e.preventDefault();
                  handleDownloadPdf(catPdfFormUrl, 'WQ-Monitoring-Data-Sheet-StreamWatch-2023.pdf');
                }}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 px-4 py-3 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold shadow-sm transition-colors"
              >
                {downloadSuccessMap['WQ-Monitoring-Data-Sheet-StreamWatch-2023.pdf'] ? (
                  <>
                    <Check className="w-5 h-5 text-[#6FC934]" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span>Download Blank PDF</span>
                  </>
                )}
              </a>

              <a
                href="mailto:jsmith@thewatershed.org?subject=StreamWatch%20CAT%20Data%20Sheet"
                className="w-full min-h-[48px] flex items-center justify-center gap-2 px-4 py-3 bg-[#EDF7FD] hover:bg-[#DFF1FB] border border-[#9ACDED] text-[#083D63] rounded-xl text-base font-bold transition-colors"
              >
                <Mail className="w-5 h-5 text-[#1077BF]" />
                <span>Email Form to Jian</span>
              </a>

              <button
                type="button"
                aria-expanded={showCatDetails}
                onClick={() => setShowCatDetails((prev) => !prev)}
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0A1118] font-bold text-base transition-colors"
              >
                <span>{showCatDetails ? 'Hide Team Details' : 'Print & Meter Return Info'}</span>
                {showCatDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* TEAM 3: BIOLOGICAL ACTION TEAM (BAT) */}
        {(selectedTeam === 'all' || selectedTeam === 'bat') && (
          <div className="bg-white rounded-2xl border-2 border-[#1077BF]/75 p-5 sm:p-6 shadow-2xs flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <EditableBlock
                blockKey="upload_bat_title"
                as="h3"
                className="text-xl font-bold text-[#0A1118]"
                defaultText="Biological Team (BAT)"
              />
              <EditableBlock
                blockKey="upload_bat_desc"
                as="p"
                className="text-base text-slate-700 leading-relaxed"
                defaultText="Spring sampling. Print a field sheet below and bring paper forms to the lab."
              />

              {/* Dropdown to pick which BAT PDF to download or preview */}
              <div className="pt-1">
                <label
                  htmlFor="bat-sheet-select"
                  className="block text-sm font-bold text-[#083D63] mb-1.5"
                >
                  <EditableBlock
                    blockKey="upload_bat_sheets_heading"
                    defaultText="Blank Field Sheets (PDF):"
                  />
                </label>
                <select
                  id="bat-sheet-select"
                  value={selectedBatSheet}
                  onChange={(e) => setSelectedBatSheet(e.target.value as 'macro' | 'high' | 'low')}
                  className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF]"
                >
                  <option value="macro">1. Habitat &amp; Macro Data Sheet</option>
                  <option value="high">2. High Gradient (Rocky Riffles)</option>
                  <option value="low">3. Low Gradient (Slow/Sandy)</option>
                </select>
              </div>

              {showBatChecklist && (
                <div className="space-y-3 pt-1">
                  <div className="bg-[#EEF9E5]/85 border border-[#6FC934]/60 rounded-xl p-4 space-y-2 text-sm sm:text-base text-[#0A1118]">
                    <EditableBlock
                      blockKey="upload_bat_dropoff_checklist_title"
                      as="span"
                      className="font-bold text-[#2C5E0C] block"
                      defaultText="Drop-Off Checklist:"
                    />
                    <ul className="space-y-1.5 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#428915] shrink-0 mt-1" />
                        <EditableBlock
                          blockKey="upload_bat_dropoff_item1"
                          defaultText="Completed paper data sheet in pencil."
                        />
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#428915] shrink-0 mt-1" />
                        <EditableBlock
                          blockKey="upload_bat_dropoff_item2"
                          defaultText="100-organism jar in 95% ethanol with pencil label."
                        />
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#428915] shrink-0 mt-1" />
                        <EditableBlock
                          blockKey="upload_bat_dropoff_item3"
                          defaultText="Deliver to Watershed Center (Apr 12 – May 23, 2026)."
                        />
                      </li>
                    </ul>
                  </div>

                  {/* All 3 BAT Sheet Descriptions & Direct Buttons */}
                  <div className="space-y-2 text-sm">
                    <div className="p-3 rounded-xl bg-[#F5FAFE] border border-[#9ACDED]/70 space-y-1">
                      <EditableBlock
                        blockKey="upload_bat_sheet1_title"
                        as="span"
                        className="block font-bold text-[#0A1118]"
                        defaultText="Habitat & Macro Data Sheet"
                      />
                      <EditableBlock
                        blockKey="upload_bat_sheet1_desc"
                        as="p"
                        className="text-slate-600"
                        defaultText="Main 2-page sheet for stream reach, depth, and macros."
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5FAFE] border border-[#9ACDED]/70 space-y-1">
                      <EditableBlock
                        blockKey="upload_bat_sheet2_title"
                        as="span"
                        className="block font-bold text-[#0A1118]"
                        defaultText="High Gradient Assessment"
                      />
                      <EditableBlock
                        blockKey="upload_bat_sheet2_desc"
                        as="p"
                        className="text-slate-600"
                        defaultText="For rocky, fast-flowing streams."
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5FAFE] border border-[#9ACDED]/70 space-y-1">
                      <EditableBlock
                        blockKey="upload_bat_sheet3_title"
                        as="span"
                        className="block font-bold text-[#0A1118]"
                        defaultText="Low Gradient Assessment"
                      />
                      <EditableBlock
                        blockKey="upload_bat_sheet3_desc"
                        as="p"
                        className="text-slate-600"
                        defaultText="For slow-moving, sandy, or muddy streams."
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(activeBatSheet.url, activeBatSheet.filename)}
                  className="flex-1 min-h-[48px] flex items-center justify-center gap-2 px-4 py-3 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold shadow-sm transition-colors whitespace-nowrap"
                >
                  {downloadSuccessMap[activeBatSheet.filename] ? (
                    <>
                      <Check className="w-5 h-5 text-[#6FC934]" />
                      <span>Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5" />
                      <span>Download PDF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPreviewPdf({
                      url: activeBatSheet.url,
                      title: activeBatSheet.title,
                    })
                  }
                  className="min-h-[48px] px-4 py-3 bg-[#EDF7FD] hover:bg-[#DFF1FB] text-[#083D63] border border-[#9ACDED] rounded-xl text-base font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Eye className="w-5 h-5 text-[#1077BF]" />
                  <span>View</span>
                </button>
              </div>

              <button
                type="button"
                aria-expanded={showBatChecklist}
                onClick={() => setShowBatChecklist((prev) => !prev)}
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0A1118] font-bold text-base transition-colors"
              >
                <span>{showBatChecklist ? 'Hide Checklist & Guide' : 'Drop-Off Checklist & Guide'}</span>
                {showBatChecklist ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* IN-APP PDF PREVIEW & PRINT MODAL */}
      {previewPdf && (
        <div className="fixed inset-0 bg-[#0A1118]/75 z-50 flex items-center justify-center p-3 sm:p-6 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col border border-[#9ACDED] overflow-hidden">
            <div className="bg-[#0A1118] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#1077BF]/50">
              <div className="flex items-center gap-2.5 truncate">
                <FileText className="w-5 h-5 text-[#6FC934] shrink-0" />
                <h3 className="font-bold text-base sm:text-lg truncate">{previewPdf.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadPdf(
                      previewPdf.url,
                      `${previewPdf.title.replace(/\s+/g, '-')}.pdf`
                    )
                  }
                  className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1077BF] hover:bg-[#0B5990] text-white text-sm font-bold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  aria-label="Close Preview"
                  onClick={() => setPreviewPdf(null)}
                  className="text-slate-300 hover:text-white p-1.5"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#F5FAFE] relative">
              <iframe
                src={`${previewPdf.url}#toolbar=1&navpanes=0`}
                className="w-full h-full border-0"
                title={previewPdf.title}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
