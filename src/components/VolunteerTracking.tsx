import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  HelpCircle,
  Search,
  Calendar,
  Wrench,
  Edit2,
  X,
  User,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  WatershedSite,
  EquipmentAndAccreditation,
  SamplingStatus,
  StreamWatchTeam,
} from '../types.ts';
import { filterSites, calculateSiteMetrics } from '../utils/dashboardLogic.ts';
import { EditableBlock } from './EditableBlock.tsx';

interface VolunteerTrackingProps {
  sites: WatershedSite[];
  equipmentChecks: EquipmentAndAccreditation[];
  isCoordinatorMode: boolean;
  canManageSites?: boolean;
  onUpdateSite: (
    siteId: string,
    newStatus: SamplingStatus,
    sampledDate?: string | null,
    leadName?: string,
    notes?: string
  ) => void;
  onSaveSite?: (site: WatershedSite, originalSiteId?: string) => Promise<void> | void;
  onDeleteSite?: (siteId: string) => Promise<void> | void;
  onUpdateEquipment?: (id: string, newStatus: EquipmentAndAccreditation['status']) => void;
  onSaveEquipmentCheck?: (item: EquipmentAndAccreditation) => void;
  onAddEquipmentCheck?: (item: EquipmentAndAccreditation) => void;
}

export const VolunteerTracking: React.FC<VolunteerTrackingProps> = ({
  sites,
  equipmentChecks,
  isCoordinatorMode,
  canManageSites = false,
  onUpdateSite,
  onSaveSite,
  onDeleteSite,
  onUpdateEquipment,
  onSaveEquipmentCheck,
  onAddEquipmentCheck,
}) => {
  // Filters
  const [teamFilter, setTeamFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSiteSearch, setShowSiteSearch] = useState<boolean>(false);

  // Active View within Tracking (controlled by large dropdown)
  const [activeSubTab, setActiveSubTab] = useState<'sites' | 'schedules' | 'equipment' | 'selfcheck'>('sites');

  // Collapsible details states
  const [expandedSiteIds, setExpandedSiteIds] = useState<Record<string, boolean>>({});
  const [expandedScheduleTeams, setExpandedScheduleTeams] = useState<Record<string, boolean>>({});
  const [expandedEquipmentIds, setExpandedEquipmentIds] = useState<Record<string, boolean>>({});

  // Volunteer Update Status Modal state
  const [editingSite, setEditingSite] = useState<WatershedSite | null>(null);
  const [modalStatus, setModalStatus] = useState<SamplingStatus>('completed');
  const [modalDate, setModalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [modalLead, setModalLead] = useState<string>('');
  const [modalNotes, setModalNotes] = useState<string>('');

  // Staff Site Manager (Add / Rename / Edit All Fields / Delete) state
  const [siteManagerMode, setSiteManagerMode] = useState<'create' | 'edit' | null>(null);
  const [originalManagedSiteId, setOriginalManagedSiteId] = useState<string | undefined>(undefined);
  const [siteFormId, setSiteFormId] = useState('');
  const [siteFormName, setSiteFormName] = useState('');
  const [siteFormWaterbody, setSiteFormWaterbody] = useState('');
  const [siteFormTeam, setSiteFormTeam] = useState<StreamWatchTeam>('Chemical Action Team');
  const [siteFormSubteam, setSiteFormSubteam] = useState<WatershedSite['subteam']>('Hanna Meter');
  const [siteFormFrequency, setSiteFormFrequency] = useState('Monthly (3rd Weekend)');
  const [siteFormNextDueDate, setSiteFormNextDueDate] = useState('2026-04-18');
  const [siteFormStatus, setSiteFormStatus] = useState<SamplingStatus>('due_soon');
  const [siteFormLastSampled, setSiteFormLastSampled] = useState('');
  const [siteFormLead, setSiteFormLead] = useState('');
  const [siteFormNotes, setSiteFormNotes] = useState('');
  const [siteFormError, setSiteFormError] = useState('');
  const [sitePendingDelete, setSitePendingDelete] = useState<WatershedSite | null>(null);

  // Volunteer Self-Check state
  const [lookupName, setLookupName] = useState<string>('');
  const [lookupResult, setLookupResult] = useState<{
    found: boolean;
    name: string;
    sites: WatershedSite[];
    equipment: EquipmentAndAccreditation[];
  } | null>(null);

  // Edit Equipment Modal state (for Jian)
  const [editingEquipment, setEditingEquipment] = useState<EquipmentAndAccreditation | null>(null);
  const [isAddingEquipment, setIsAddingEquipment] = useState<boolean>(false);
  const [eqItem, setEqItem] = useState('');
  const [eqTeam, setEqTeam] = useState<StreamWatchTeam>('Chemical Action Team');
  const [eqLead, setEqLead] = useState('');
  const [eqDeadline, setEqDeadline] = useState('');
  const [eqStatus, setEqStatus] = useState<EquipmentAndAccreditation['status']>('valid');
  const [eqDetails, setEqDetails] = useState('');

  const toggleSiteDetails = (id: string) => {
    setExpandedSiteIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleScheduleRules = (teamKey: string) => {
    setExpandedScheduleTeams((prev) => ({ ...prev, [teamKey]: !prev[teamKey] }));
  };

  const toggleEquipmentDetails = (id: string) => {
    setExpandedEquipmentIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenEditEquipment = (item: EquipmentAndAccreditation) => {
    setEditingEquipment(item);
    setIsAddingEquipment(false);
    setEqItem(item.itemOrRole);
    setEqTeam(item.team);
    setEqLead(item.assignedLead);
    setEqDeadline(item.deadline);
    setEqStatus(item.status);
    setEqDetails(item.details);
  };

  const handleOpenAddEquipment = () => {
    setEditingEquipment(null);
    setIsAddingEquipment(true);
    setEqItem('');
    setEqTeam('Chemical Action Team');
    setEqLead('');
    setEqDeadline('');
    setEqStatus('valid');
    setEqDetails('');
  };

  const handleSaveEquipmentForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqItem.trim() || !eqDeadline.trim()) return;

    if (isAddingEquipment && onAddEquipmentCheck) {
      onAddEquipmentCheck({
        id: `eq-${Date.now()}`,
        itemOrRole: eqItem.trim(),
        team: eqTeam,
        assignedLead: eqLead.trim() || 'Unassigned',
        deadline: eqDeadline.trim(),
        status: eqStatus,
        details: eqDetails.trim() || 'Routine inspection check',
      });
    } else if (editingEquipment && onSaveEquipmentCheck) {
      onSaveEquipmentCheck({
        ...editingEquipment,
        itemOrRole: eqItem.trim(),
        team: eqTeam,
        assignedLead: eqLead.trim(),
        deadline: eqDeadline.trim(),
        status: eqStatus,
        details: eqDetails.trim(),
      });
    }

    setEditingEquipment(null);
    setIsAddingEquipment(false);
  };

  // Compute metrics
  const metrics = calculateSiteMetrics(sites);
  const filteredSites = filterSites(sites, teamFilter, statusFilter, searchQuery);

  const handleOpenEdit = (site: WatershedSite) => {
    setEditingSite(site);
    setModalStatus(site.status);
    setModalDate(site.lastSampledDate || new Date().toISOString().split('T')[0]);
    setModalLead(site.assignedVolunteerLead);
    setModalNotes(site.notes || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSite) return;

    onUpdateSite(
      editingSite.id,
      modalStatus,
      modalStatus === 'completed' ? modalDate : modalStatus === 'not_scheduled' ? null : modalDate,
      modalLead,
      modalNotes
    );
    setEditingSite(null);
  };

  const defaultFrequencyForTeam = (team: StreamWatchTeam) => {
    if (team === 'Chemical Action Team') return 'Monthly (3rd Weekend)';
    if (team === 'Biological Action Team') return 'Spring Window (Apr 12 - May 23)';
    return 'Summer Sundays (Session A)';
  };

  const defaultSubteamForTeam = (team: StreamWatchTeam): WatershedSite['subteam'] => {
    if (team === 'Chemical Action Team') return 'Hanna Meter';
    if (team === 'Biological Action Team') return 'Macroinvertebrates';
    return 'E. coli Bacteria';
  };

  const handleOpenAddSite = () => {
    setSiteManagerMode('create');
    setOriginalManagedSiteId(undefined);
    setSiteFormId('');
    setSiteFormName('');
    setSiteFormWaterbody('');
    setSiteFormTeam('Chemical Action Team');
    setSiteFormSubteam('Hanna Meter');
    setSiteFormFrequency('Monthly (3rd Weekend)');
    setSiteFormNextDueDate(new Date().toISOString().split('T')[0]);
    setSiteFormStatus('due_soon');
    setSiteFormLastSampled('');
    setSiteFormLead('');
    setSiteFormNotes('');
    setSiteFormError('');
  };

  const handleOpenManageSite = (site: WatershedSite) => {
    setSiteManagerMode('edit');
    setOriginalManagedSiteId(site.id);
    setSiteFormId(site.id);
    setSiteFormName(site.name);
    setSiteFormWaterbody(site.waterbody);
    setSiteFormTeam(site.team);
    setSiteFormSubteam(site.subteam || defaultSubteamForTeam(site.team));
    setSiteFormFrequency(site.frequency);
    setSiteFormNextDueDate(site.nextDueDate);
    setSiteFormStatus(site.status);
    setSiteFormLastSampled(site.lastSampledDate || '');
    setSiteFormLead(site.assignedVolunteerLead);
    setSiteFormNotes(site.notes || '');
    setSiteFormError('');
  };

  const handleSaveSiteManager = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteFormError('');

    const cleanId = siteFormId.trim();
    const cleanName = siteFormName.trim();
    const cleanWaterbody = siteFormWaterbody.trim();

    if (!cleanId || !/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
      setSiteFormError('Site ID can only contain letters, numbers, dashes (-), or underscores (_).');
      return;
    }

    const isDuplicateId = sites.some(
      (s) => s.id.toLowerCase() === cleanId.toLowerCase() && s.id !== originalManagedSiteId
    );
    if (isDuplicateId) {
      setSiteFormError(`Site ID "${cleanId}" already exists. Choose a unique Site ID.`);
      return;
    }

    if (!cleanName || !cleanWaterbody) {
      setSiteFormError('Please provide both a Site Name and Waterbody.');
      return;
    }

    const cleanedNotes = siteFormNotes.trim();
    const payload: WatershedSite = {
      id: cleanId,
      name: cleanName,
      waterbody: cleanWaterbody,
      team: siteFormTeam,
      ...(siteFormSubteam ? { subteam: siteFormSubteam } : {}),
      frequency: siteFormFrequency.trim() || defaultFrequencyForTeam(siteFormTeam),
      status: siteFormStatus,
      lastSampledDate: siteFormLastSampled.trim() ? siteFormLastSampled.trim() : null,
      nextDueDate: siteFormNextDueDate.trim() || 'TBD',
      assignedVolunteerLead: siteFormLead.trim() || 'Unassigned',
      ...(cleanedNotes ? { notes: cleanedNotes } : {}),
    };

    try {
      if (onSaveSite) {
        await onSaveSite(payload, originalManagedSiteId);
      }
      setSiteManagerMode(null);
    } catch {
      setSiteFormError('Could not save site changes to cloud storage. Please verify fields and try again.');
    }
  };

  const handleConfirmDeleteSite = async () => {
    if (!sitePendingDelete) return;
    if (onDeleteSite) {
      await onDeleteSite(sitePendingDelete.id);
    }
    setSitePendingDelete(null);
  };

  const handleSelfLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupName.trim()) return;

    const query = lookupName.trim().toLowerCase();
    const matchedSites = sites.filter((s) => s.assignedVolunteerLead.toLowerCase().includes(query));
    const matchedGear = equipmentChecks.filter((item) => item.assignedLead.toLowerCase().includes(query));

    setLookupResult({
      found: matchedSites.length > 0 || matchedGear.length > 0,
      name: lookupName.trim(),
      sites: matchedSites,
      equipment: matchedGear,
    });
  };

  const getStatusLabel = (status: SamplingStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-semibold bg-[#EEF9E5] text-[#2C5E0C] border border-[#6FC934]/70 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-[#428915] shrink-0" />
            <span>Sampled</span>
          </span>
        );
      case 'due_soon':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-semibold bg-amber-100 text-amber-950 border border-amber-300 whitespace-nowrap">
            <Clock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Due Soon</span>
          </span>
        );
      case 'overdue':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-semibold bg-rose-100 text-rose-950 border border-rose-300 whitespace-nowrap">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>Overdue</span>
          </span>
        );
      case 'not_scheduled':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-semibold bg-[#EDF7FD] text-[#083D63] border border-[#9ACDED] whitespace-nowrap">
            <HelpCircle className="w-4 h-4 text-[#1077BF] shrink-0" />
            <span>Off Season</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Simple Top Hero Banner */}
      <div className="bg-gradient-to-br from-[#0A1118] via-[#0B5990] to-[#1077BF] rounded-2xl text-white p-5 sm:p-6 shadow-sm border border-[#1077BF]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <EditableBlock
              blockKey="tracking_title"
              as="h2"
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
              defaultText="Sampling Tracker"
            />
            <EditableBlock
              blockKey="tracking_subtitle"
              as="p"
              className="text-[#E0F2FC] text-base max-w-2xl leading-relaxed"
              defaultText="Check site schedules, see due dates, and log your samples."
            />
          </div>

          {/* Simple Completion Summary */}
          <div className="bg-[#0A1118]/60 border border-[#9ACDED]/40 rounded-xl p-4 min-w-[260px] space-y-2 tabular-nums">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-base font-semibold text-white">
                {metrics.completed} of {metrics.total} Sampled
              </span>
              <span className="text-xl font-extrabold text-[#6FC934]">
                {metrics.completionPercentage}%
              </span>
            </div>
            <div className="w-full bg-[#0A1118]/80 rounded-full h-3.5 overflow-hidden border border-white/15">
              <div
                className="bg-[#6FC934] h-full rounded-full transition-all duration-500"
                style={{ width: `${metrics.completionPercentage}%` }}
              />
            </div>
            <p className="text-sm text-[#E0F2FC]">
              {metrics.dueSoon} due soon · {metrics.overdue} overdue
            </p>
          </div>
        </div>
      </div>

      {/* Front-Page Dropdown Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#9ACDED]/80 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          {/* Primary View Dropdown */}
          <div>
            <label
              htmlFor="tracking-view-select"
              className="block text-sm font-bold text-[#083D63] mb-1.5"
            >
              Show
            </label>
            <select
              id="tracking-view-select"
              value={activeSubTab}
              onChange={(e) =>
                setActiveSubTab(e.target.value as 'sites' | 'schedules' | 'equipment' | 'selfcheck')
              }
              className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-[#EDF7FD] border-2 border-[#1077BF]/50 rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
            >
              <option value="sites">Active Sites ({filteredSites.length})</option>
              <option value="schedules">2026 Team Schedules</option>
              <option value="equipment">Equipment &amp; Checks ({equipmentChecks.length})</option>
              <option value="selfcheck">Find My Sites</option>
            </select>
          </div>

          {activeSubTab === 'sites' && (
            <>
              <div>
                <label
                  htmlFor="tracking-team-select"
                  className="block text-sm font-bold text-[#083D63] mb-1.5"
                >
                  Team
                </label>
                <select
                  id="tracking-team-select"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-white border border-slate-300 rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
                >
                  <option value="All">All Teams</option>
                  <option value="Chemical Action Team">Chemical (CAT)</option>
                  <option value="Biological Action Team">Biological (BAT)</option>
                  <option value="Bacterial Action Team">Bacterial (BACT)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="tracking-status-select"
                  className="block text-sm font-bold text-[#083D63] mb-1.5"
                >
                  Status
                </label>
                <select
                  id="tracking-status-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-white border border-slate-300 rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
                >
                  <option value="All">All Statuses</option>
                  <option value="completed">Sampled</option>
                  <option value="due_soon">Due Soon</option>
                  <option value="overdue">Overdue</option>
                  <option value="not_scheduled">Off Season</option>
                </select>
              </div>

              <div>
                <button
                  type="button"
                  aria-expanded={showSiteSearch}
                  onClick={() => setShowSiteSearch((prev) => !prev)}
                  className={`w-full min-h-[48px] px-4 py-2 rounded-xl border text-base font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    showSiteSearch || searchQuery
                      ? 'bg-[#0A1118] text-white border-[#0A1118]'
                      : 'bg-[#EDF7FD] hover:bg-[#DFF1FB] text-[#083D63] border-[#9ACDED]'
                  }`}
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>{showSiteSearch ? 'Hide Search' : 'Search Sites'}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Collapsible Search Box */}
        {activeSubTab === 'sites' && showSiteSearch && (
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1077BF]" />
              <input
                type="text"
                placeholder="Type site ID (e.g. SB1), creek name, or volunteer name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[48px] pl-11 pr-4 py-2 text-base border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
              />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[48px] px-5 py-2 bg-slate-100 hover:bg-slate-200 text-[#0A1118] rounded-xl text-base font-semibold whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* VIEW 1: ACTIVE SITES */}
      {activeSubTab === 'sites' && (
        <div className="space-y-4">
          {canManageSites && (
            <div className="bg-[#EDF7FD] border border-[#9ACDED] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#083D63]">
                  Staff Site Management ({sites.length} total sites)
                </p>
                <p className="text-xs text-slate-600">
                  Add new monitoring sites, rename sites or IDs, assign volunteer names, or remove inactive sites.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddSite}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-sm sm:text-base font-bold shadow-xs transition-colors whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>Add Site</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSites.map((site) => {
              const isExpanded = !!expandedSiteIds[site.id];
              return (
                <div
                  key={site.id}
                  className={`bg-white rounded-2xl border p-5 flex flex-col justify-between shadow-2xs transition-colors ${
                    site.status === 'completed'
                      ? 'border-[#6FC934]/75'
                      : site.status === 'due_soon'
                      ? 'border-amber-300 bg-amber-50/20'
                      : site.status === 'overdue'
                      ? 'border-rose-300 bg-rose-50/25'
                      : 'border-[#9ACDED]/85'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-base bg-[#0A1118] text-white px-3 py-1 rounded-lg tabular-nums">
                        {site.id}
                      </span>
                      {getStatusLabel(site.status)}
                    </div>

                    <h3 className="font-bold text-[#0A1118] text-lg leading-snug">{site.name}</h3>

                    <div className="text-base text-slate-700 space-y-1 tabular-nums">
                      <p>
                        {site.team.replace(' Action Team', '')} · Due{' '}
                        <strong className="text-[#0A1118]">{site.nextDueDate}</strong>
                      </p>
                      <p>
                        Lead: <strong className="text-[#0B5990]">{site.assignedVolunteerLead}</strong>
                      </p>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-sm sm:text-base text-slate-700 tabular-nums">
                        <p>
                          <span className="text-slate-500">Waterbody:</span>{' '}
                          <strong className="text-[#0A1118]">{site.waterbody}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Schedule:</span>{' '}
                          <strong className="text-[#0A1118]">{site.frequency}</strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Last Sampled:</span>{' '}
                          <strong className="text-[#0A1118]">
                            {site.lastSampledDate || 'Not yet sampled'}
                          </strong>
                        </p>
                        {site.notes && (
                          <div className="p-3 bg-[#F5FAFE] rounded-xl text-sm text-slate-800 border border-[#9ACDED]/60 leading-relaxed">
                            <span className="font-bold text-[#083D63] block mb-0.5">Site Notes:</span>
                            {site.notes}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Two large clear buttons */}
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(site)}
                        className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 text-sm sm:text-base font-bold rounded-xl border transition-colors whitespace-nowrap ${
                          site.status === 'completed'
                            ? 'bg-[#EEF9E5] hover:bg-[#DFF3CF] text-[#2C5E0C] border-[#6FC934]/75'
                            : 'bg-[#1077BF] hover:bg-[#0B5990] text-white border-[#1077BF]'
                        }`}
                      >
                        <Edit2 className="w-4 h-4 shrink-0" />
                        <span>Update Status</span>
                      </button>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleSiteDetails(site.id)}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 text-sm sm:text-base font-semibold rounded-xl border border-[#9ACDED] bg-[#EDF7FD] hover:bg-[#DFF1FB] text-[#083D63] transition-colors whitespace-nowrap"
                      >
                        <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    </div>

                    {canManageSites && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleOpenManageSite(site)}
                          className="min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0A1118] transition-colors whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1077BF] shrink-0" />
                          <span>Edit Site</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSitePendingDelete(site)}
                          className="min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-800 transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSites.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-[#9ACDED]/70 p-6 space-y-3">
              <p className="text-slate-700 text-base">No stream sites match your filters.</p>
              <button
                type="button"
                onClick={() => {
                  setTeamFilter('All');
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
                className="min-h-[48px] px-5 py-2.5 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold"
              >
                Show All Sites
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: 2026 TEAM SCHEDULES */}
      {activeSubTab === 'schedules' && (
        <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-5 sm:p-6 shadow-2xs space-y-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0A1118] flex items-center gap-2">
              <Calendar className="w-6 h-6 text-[#1077BF] shrink-0" />
              <span>2026 Team Schedules</span>
            </h3>
            <p className="text-base text-slate-600 mt-1">
              Choose a team below to read its full rules and dates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* CAT */}
            <div className="bg-[#EDF7FD]/75 rounded-2xl p-5 border border-[#9ACDED] flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h4 className="font-bold text-[#0A1118] text-lg">Chemical Team (CAT)</h4>
                <p className="text-base font-semibold text-[#0B5990]">
                  Monthly · 3rd Weekend (Sat &amp; Sun)
                </p>
                <p className="text-sm sm:text-base text-slate-700">
                  Sample 10:00 AM – 12:00 PM. Drop off bottles within 24 hours.
                </p>

                {expandedScheduleTeams['cat'] && (
                  <ul className="pt-3 border-t border-[#9ACDED]/70 text-sm sm:text-base text-slate-800 space-y-2 leading-relaxed">
                    <li>• <strong>Hanna Meter Team:</strong> Drop off paper sheets in person.</li>
                    <li>• <strong>Wet Chemistry Team:</strong> Email PDF sheet to Jian within 24 hours.</li>
                    <li>• <strong>Meter Return Dates:</strong> Mar 16, Jun 22, Sep 21, Dec 21.</li>
                    <li>• <strong>Annual QA/QC:</strong> Attend 1 check-in session per year.</li>
                  </ul>
                )}
              </div>

              <button
                type="button"
                aria-expanded={!!expandedScheduleTeams['cat']}
                onClick={() => toggleScheduleRules('cat')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F5FAFE] border border-[#9ACDED] text-[#083D63] text-base font-bold flex items-center justify-center gap-1.5"
              >
                <span>{expandedScheduleTeams['cat'] ? 'Hide Rules' : 'View Rules'}</span>
                {expandedScheduleTeams['cat'] ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* BAT */}
            <div className="bg-[#EEF9E5]/80 rounded-2xl p-5 border border-[#6FC934]/70 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h4 className="font-bold text-[#0A1118] text-lg">Biological Team (BAT)</h4>
                <p className="text-base font-semibold text-[#2C5E0C]">
                  Spring · April 12 – May 23, 2026
                </p>
                <p className="text-sm sm:text-base text-slate-700">
                  Kick-net sampling for stream insects with a 100-bug jar.
                </p>

                {expandedScheduleTeams['bat'] && (
                  <ul className="pt-3 border-t border-[#6FC934]/50 text-sm sm:text-base text-slate-800 space-y-2 leading-relaxed">
                    <li>• <strong>Kickoff Day:</strong> Sat, April 11 (1:30 – 4:00 PM).</li>
                    <li>• <strong>Field Check Day:</strong> Sat, April 18 (Rain date: April 25).</li>
                    <li>• <strong>Certification:</strong> Renew every 3 years.</li>
                    <li>• <strong>Submission:</strong> Bring paper forms and ethanol jar to Jian.</li>
                  </ul>
                )}
              </div>

              <button
                type="button"
                aria-expanded={!!expandedScheduleTeams['bat']}
                onClick={() => toggleScheduleRules('bat')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F7FCF2] border border-[#6FC934]/75 text-[#2C5E0C] text-base font-bold flex items-center justify-center gap-1.5"
              >
                <span>{expandedScheduleTeams['bat'] ? 'Hide Rules' : 'View Rules'}</span>
                {expandedScheduleTeams['bat'] ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* BACT */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-300 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h4 className="font-bold text-[#0A1118] text-lg">Bacterial Team (BACT)</h4>
                <p className="text-base font-semibold text-[#083D63]">
                  Summer Sundays · May 17 – Aug 23
                </p>
                <p className="text-sm sm:text-base text-slate-700">
                  Sunday morning collection. Bring chilled bottle to lab by 1:00 PM.
                </p>

                {expandedScheduleTeams['bact'] && (
                  <ul className="pt-3 border-t border-slate-200 text-sm sm:text-base text-slate-800 space-y-2 leading-relaxed">
                    <li>• <strong>Session A:</strong> May 17 – June 14</li>
                    <li>• <strong>Session B:</strong> June 21 – July 19</li>
                    <li>• <strong>Session C:</strong> July 26 – August 23</li>
                    <li>• <strong>Drop-off Rule:</strong> Within 5 hours on ice (&lt;10°C), before 1:00 PM.</li>
                    <li>• <strong>Form:</strong> Submit online via Survey123.</li>
                  </ul>
                )}
              </div>

              <button
                type="button"
                aria-expanded={!!expandedScheduleTeams['bact']}
                onClick={() => toggleScheduleRules('bact')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-[#0A1118] text-base font-bold flex items-center justify-center gap-1.5"
              >
                <span>{expandedScheduleTeams['bact'] ? 'Hide Rules' : 'View Rules'}</span>
                {expandedScheduleTeams['bact'] ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: EQUIPMENT & CHECKS */}
      {activeSubTab === 'equipment' && (
        <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1118] flex items-center gap-2">
                <Wrench className="w-6 h-6 text-[#1077BF] shrink-0" />
                <EditableBlock
                  blockKey="tracking_equipment_title"
                  defaultText="Equipment & Accreditation"
                />
              </h3>
              <EditableBlock
                blockKey="tracking_equipment_subtitle"
                as="p"
                className="text-base text-slate-600 mt-1"
                defaultText="Meter return dates, gear checks, and volunteer certifications."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="text-sm sm:text-base bg-[#EDF7FD] px-3.5 py-2 rounded-xl text-[#083D63] border border-[#9ACDED] font-semibold">
                <EditableBlock
                  blockKey="tracking_next_deadline_badge"
                  defaultText="Next Due: March 16 (Meter Return)"
                />
              </div>
              {isCoordinatorMode && (
                <button
                  type="button"
                  onClick={handleOpenAddEquipment}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add Check</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {equipmentChecks.map((item) => {
              const isExpanded = !!expandedEquipmentIds[item.id];
              return (
                <div
                  key={item.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between space-y-3 ${
                    item.status === 'valid'
                      ? 'bg-white border-[#6FC934]/75'
                      : item.status === 'maintenance_required'
                      ? 'bg-rose-50/35 border-rose-300'
                      : 'bg-amber-50/35 border-amber-300'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-[#0B5990]">{item.team}</span>
                      <span
                        className={`text-sm font-bold px-2.5 py-0.5 rounded-lg whitespace-nowrap ${
                          item.status === 'valid'
                            ? 'bg-[#EEF9E5] text-[#2C5E0C] border border-[#6FC934]/70'
                            : item.status === 'maintenance_required'
                            ? 'bg-rose-100 text-rose-950 border border-rose-300'
                            : 'bg-amber-100 text-amber-950 border border-amber-300'
                        }`}
                      >
                        {item.status === 'valid'
                          ? 'Up to Date'
                          : item.status === 'maintenance_required'
                          ? 'Action Needed'
                          : 'Due Soon'}
                      </span>
                    </div>

                    <h4 className="font-bold text-[#0A1118] text-lg">{item.itemOrRole}</h4>

                    <div className="text-base text-slate-700 space-y-0.5 tabular-nums">
                      <p>
                        Lead: <strong className="text-[#0B5990]">{item.assignedLead}</strong>
                      </p>
                      <p>
                        Deadline: <strong className="text-[#0A1118]">{item.deadline}</strong>
                      </p>
                    </div>

                    {isExpanded && (
                      <p className="mt-2 text-sm sm:text-base text-slate-800 leading-relaxed bg-[#F5FAFE] p-3 rounded-xl border border-[#9ACDED]/60">
                        {item.details}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleEquipmentDetails(item.id)}
                      className="min-h-[44px] flex-1 px-3.5 py-2 rounded-xl bg-[#EDF7FD] hover:bg-[#DFF1FB] border border-[#9ACDED] text-[#083D63] text-base font-semibold flex items-center justify-center gap-1.5"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {isCoordinatorMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEditEquipment(item)}
                          className="min-h-[44px] px-3.5 py-2 text-sm sm:text-base font-semibold rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0A1118]"
                        >
                          Edit
                        </button>
                        {onUpdateEquipment && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateEquipment(
                                item.id,
                                item.status === 'valid' ? 'maintenance_required' : 'valid'
                              )
                            }
                            className="min-h-[44px] px-3.5 py-2 text-sm sm:text-base font-semibold rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0A1118]"
                          >
                            Toggle
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: FIND MY SITES */}
      {activeSubTab === 'selfcheck' && (
        <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-6 shadow-2xs max-w-2xl mx-auto space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-[#EDF7FD] text-[#1077BF] border border-[#9ACDED] rounded-full flex items-center justify-center mx-auto">
              <User className="w-6 h-6" />
            </div>
            <EditableBlock
              blockKey="tracking_selfcheck_title"
              as="h3"
              className="text-2xl font-bold text-[#0A1118]"
              defaultText="Find My Sites"
            />
            <EditableBlock
              blockKey="tracking_selfcheck_subtitle"
              as="p"
              className="text-base text-slate-600 max-w-md mx-auto leading-relaxed"
              defaultText="Type your first name to see your assigned sites and gear."
            />
          </div>

          <form onSubmit={handleSelfLookup} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Type your first name or initials..."
              value={lookupName}
              onChange={(e) => setLookupName(e.target.value)}
              className="flex-1 min-h-[48px] px-4 py-2 text-base border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#1077BF] focus:border-[#1077BF]"
            />
            <button
              type="submit"
              className="min-h-[48px] px-6 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold transition-colors whitespace-nowrap"
            >
              Find My Sites
            </button>
          </form>

          {lookupResult && (
            <div className="p-4 rounded-xl border border-[#9ACDED] bg-[#F5FAFE] space-y-4">
              <div className="flex items-center justify-between text-base">
                <strong className="text-[#0A1118]">Results for &ldquo;{lookupResult.name}&rdquo;</strong>
                <span className="text-slate-600 tabular-nums">
                  {lookupResult.sites.length} site(s)
                </span>
              </div>

              {lookupResult.found ? (
                <div className="space-y-3">
                  {lookupResult.sites.map((s) => (
                    <div
                      key={s.id}
                      className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-base font-bold text-[#0A1118]">
                          <span className="font-mono mr-2">{s.id}</span>
                          {s.name}
                        </p>
                        <p className="text-sm sm:text-base text-slate-600">
                          Due {s.nextDueDate} · {s.team}
                        </p>
                      </div>
                      {getStatusLabel(s.status)}
                    </div>
                  ))}

                  {lookupResult.equipment.map((eq) => (
                    <div key={eq.id} className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-base font-bold text-[#0A1118]">
                        <span>{eq.itemOrRole}</span>
                        <span className="text-[#0B5990]">{eq.deadline}</span>
                      </div>
                      <p className="text-sm sm:text-base text-slate-600">{eq.details}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-3 text-base text-slate-600">
                  No matches found for &ldquo;{lookupResult.name}&rdquo;. Try another first name or email{' '}
                  <a href="mailto:jsmith@thewatershed.org" className="underline text-[#1077BF] font-semibold">
                    jsmith@thewatershed.org
                  </a>
                  .
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* EDIT / LOG SAMPLING MODAL */}
      {editingSite && (
        <div className="fixed inset-0 bg-[#0A1118]/65 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full border border-[#9ACDED] overflow-hidden">
            <div className="bg-[#0A1118] text-white px-5 py-4 flex items-center justify-between border-b border-[#1077BF]/40">
              <div>
                <h3 className="font-bold text-lg">Update Site {editingSite.id}</h3>
                <p className="text-sm text-[#9ACDED]">{editingSite.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingSite(null)}
                className="text-[#9ACDED] hover:text-white p-1.5"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1.5">
                  Sampling Status
                </label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value as SamplingStatus)}
                  className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                >
                  <option value="completed">Sampled (Completed)</option>
                  <option value="due_soon">Due Soon</option>
                  <option value="overdue">Overdue</option>
                  <option value="not_scheduled">Off Season / Not Scheduled</option>
                </select>
              </div>

              {modalStatus === 'completed' && (
                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1.5">
                    Date Sampled
                  </label>
                  <input
                    type="date"
                    required
                    value={modalDate}
                    onChange={(e) => setModalDate(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1.5">
                  Volunteer Name / Initials
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="First name & initial (or Unassigned)"
                  value={modalLead}
                  onChange={(e) => setModalLead(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  placeholder="Water clarity, weather, or access notes..."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSite(null)}
                  className="min-h-[44px] px-5 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / ADD EQUIPMENT & ACCREDITATION (FOR JIAN) */}
      {(editingEquipment || isAddingEquipment) && (
        <div className="fixed inset-0 bg-[#0A1118]/65 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#9ACDED] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0A1118] flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#1077BF]" />
                <span>{isAddingEquipment ? 'Add Equipment Check' : 'Edit Equipment Check'}</span>
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setEditingEquipment(null);
                  setIsAddingEquipment(false);
                }}
                className="text-slate-500 hover:text-[#0A1118] p-1"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveEquipmentForm} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1">
                  Item or Check Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  placeholder="e.g. Hanna Meter Return (Q1)"
                  value={eqItem}
                  onChange={(e) => setEqItem(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Team</label>
                  <select
                    value={eqTeam}
                    onChange={(e) => setEqTeam(e.target.value as StreamWatchTeam)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="Chemical Action Team">Chemical Action Team</option>
                    <option value="Bacterial Action Team">Bacterial Action Team</option>
                    <option value="Biological Action Team">Biological Action Team</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Assigned Lead</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="First name & initial (or Unassigned)"
                    value={eqLead}
                    onChange={(e) => setEqLead(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Deadline</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. March 16, 2026"
                    value={eqDeadline}
                    onChange={(e) => setEqDeadline(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Status</label>
                  <select
                    value={eqStatus}
                    onChange={(e) => setEqStatus(e.target.value as EquipmentAndAccreditation['status'])}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="valid">Up to Date</option>
                    <option value="maintenance_required">Action Needed</option>
                    <option value="renewal_due">Due Soon</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1">Details</label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  placeholder="Maintenance or drop-off details..."
                  value={eqDetails}
                  onChange={(e) => setEqDetails(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEquipment(null);
                    setIsAddingEquipment(false);
                  }}
                  className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold"
                >
                  {isAddingEquipment ? 'Add Check' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STAFF MODAL: ADD / RENAME / FULL EDIT SITE (COORDINATOR & DEVELOPER) */}
      {siteManagerMode && (
        <div className="fixed inset-0 bg-[#0A1118]/70 z-50 flex items-center justify-center p-4 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-[#9ACDED] overflow-hidden my-auto">
            <div className="bg-[#0A1118] text-white px-5 py-4 flex items-center justify-between border-b border-[#1077BF]/40">
              <div>
                <h3 className="font-bold text-lg">
                  {siteManagerMode === 'create' ? 'Add New Monitoring Site' : `Edit Site (${originalManagedSiteId})`}
                </h3>
                <p className="text-xs sm:text-sm text-[#9ACDED]">
                  Update site ID, name, waterbody, team schedule, or assigned volunteer.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSiteManagerMode(null)}
                className="text-[#9ACDED] hover:text-white p-1.5"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveSiteManager} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {siteFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                  {siteFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="site-form-id" className="block text-sm font-bold text-[#083D63] mb-1">
                    Site ID
                  </label>
                  <input
                    id="site-form-id"
                    type="text"
                    required
                    maxLength={128}
                    placeholder="e.g. SB1 or MR3"
                    value={siteFormId}
                    onChange={(e) => setSiteFormId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base font-mono focus:ring-2 focus:ring-[#1077BF]"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Letters, numbers, - or _
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="site-form-name" className="block text-sm font-bold text-[#083D63] mb-1">
                    Site Name / Location
                  </label>
                  <input
                    id="site-form-name"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="e.g. Millstone River at Georgetown Bridge"
                    value={siteFormName}
                    onChange={(e) => setSiteFormName(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="site-form-waterbody" className="block text-sm font-bold text-[#083D63] mb-1">
                    Waterbody
                  </label>
                  <input
                    id="site-form-waterbody"
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Stony Brook"
                    value={siteFormWaterbody}
                    onChange={(e) => setSiteFormWaterbody(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>

                <div>
                  <label htmlFor="site-form-lead" className="block text-sm font-bold text-[#083D63] mb-1">
                    Assigned Volunteer (First Name / Initials)
                  </label>
                  <input
                    id="site-form-lead"
                    type="text"
                    maxLength={120}
                    placeholder="First name & initial (or Unassigned)"
                    value={siteFormLead}
                    onChange={(e) => setSiteFormLead(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="site-form-team" className="block text-sm font-bold text-[#083D63] mb-1">
                    StreamWatch Team
                  </label>
                  <select
                    id="site-form-team"
                    value={siteFormTeam}
                    onChange={(e) => {
                      const nextTeam = e.target.value as StreamWatchTeam;
                      setSiteFormTeam(nextTeam);
                      setSiteFormSubteam(defaultSubteamForTeam(nextTeam));
                      if (siteManagerMode === 'create') {
                        setSiteFormFrequency(defaultFrequencyForTeam(nextTeam));
                      }
                    }}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="Chemical Action Team">Chemical Action Team</option>
                    <option value="Biological Action Team">Biological Action Team</option>
                    <option value="Bacterial Action Team">Bacterial Action Team</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="site-form-subteam" className="block text-sm font-bold text-[#083D63] mb-1">
                    Subteam / Method
                  </label>
                  <select
                    id="site-form-subteam"
                    value={siteFormSubteam || 'Hanna Meter'}
                    onChange={(e) => setSiteFormSubteam(e.target.value as WatershedSite['subteam'])}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="Hanna Meter">Hanna Meter</option>
                    <option value="LaMotte Wet Chemistry">LaMotte Wet Chemistry</option>
                    <option value="Macroinvertebrates">Macroinvertebrates</option>
                    <option value="E. coli Bacteria">E. coli Bacteria</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="site-form-frequency" className="block text-sm font-bold text-[#083D63] mb-1">
                    Schedule
                  </label>
                  <input
                    id="site-form-frequency"
                    type="text"
                    required
                    maxLength={120}
                    value={siteFormFrequency}
                    onChange={(e) => setSiteFormFrequency(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>

                <div>
                  <label htmlFor="site-form-status" className="block text-sm font-bold text-[#083D63] mb-1">
                    Status
                  </label>
                  <select
                    id="site-form-status"
                    value={siteFormStatus}
                    onChange={(e) => setSiteFormStatus(e.target.value as SamplingStatus)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="completed">Sampled</option>
                    <option value="due_soon">Due Soon</option>
                    <option value="overdue">Overdue</option>
                    <option value="not_scheduled">Off Season / Not Scheduled</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="site-form-due" className="block text-sm font-bold text-[#083D63] mb-1">
                    Next Due Date
                  </label>
                  <input
                    id="site-form-due"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="YYYY-MM-DD"
                    value={siteFormNextDueDate}
                    onChange={(e) => setSiteFormNextDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>

                <div>
                  <label htmlFor="site-form-last-sampled" className="block text-sm font-bold text-[#083D63] mb-1">
                    Last Sampled Date (Optional)
                  </label>
                  <input
                    id="site-form-last-sampled"
                    type="date"
                    value={siteFormLastSampled}
                    onChange={(e) => setSiteFormLastSampled(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="site-form-notes" className="block text-sm font-bold text-[#083D63] mb-1">
                  Access / Field Notes (Optional)
                </label>
                <textarea
                  id="site-form-notes"
                  rows={2}
                  maxLength={2000}
                  placeholder="Parking notes, equipment instructions, or safety reminders..."
                  value={siteFormNotes}
                  onChange={(e) => setSiteFormNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSiteManagerMode(null)}
                  className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold shadow-xs"
                >
                  {siteManagerMode === 'create' ? 'Create Site' : 'Save Site Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STAFF MODAL: DELETE SITE CONFIRMATION */}
      {sitePendingDelete && (
        <div className="fixed inset-0 bg-[#0A1118]/70 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0A1118]">
                  Delete Site {sitePendingDelete.id}?
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  This will remove <strong>{sitePendingDelete.name}</strong> from the volunteer tracker. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSitePendingDelete(null)}
                className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSite}
                className="min-h-[44px] px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-base font-bold"
              >
                Delete Site
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
