import {
  WatershedSite,
  EquipmentAndAccreditation,
  ForumPost,
  ForumComment,
  CoordinatorAnnouncement,
  StreamWatchTeam,
  SamplingStatus
} from '../types.ts';

export const INITIAL_ANNOUNCEMENTS: CoordinatorAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Spring 2026 Season Kickoff & Safety Notice',
    message: 'Welcome back StreamWatch volunteers! Please remember that water safety is our #1 priority. If stream banks are icy, flooded, or river velocity is high, do NOT enter the water. Report conditions directly to Jian. BAT Kickoff Day is scheduled for Saturday, April 11 at 1:30 PM.',
    date: 'March 1, 2026',
    priority: 'urgent',
    author: 'Jian Smith (StreamWatch Coordinator)',
    active: true,
  },
  {
    id: 'ann-2',
    title: 'Q1 Hanna Meter Maintenance Deadline: March 16',
    message: 'All CAT volunteers utilizing Hanna multi-parameter meters must return their meter kits to the Watershed Center by Monday, March 16 for quarterly sensor calibration and membrane inspection.',
    date: 'March 3, 2026',
    priority: 'normal',
    author: 'Jian Smith (StreamWatch Coordinator)',
    active: true,
  }
];

export const INITIAL_SITES: WatershedSite[] = [
  // CAT Sites (Chemical Action Team - Monthly 3rd Weekend)
  {
    id: 'SB1',
    name: 'Stony Brook at Route 206 Bridge',
    waterbody: 'Stony Brook',
    team: 'Chemical Action Team',
    subteam: 'Hanna Meter',
    frequency: 'Monthly (3rd Weekend)',
    status: 'completed',
    lastSampledDate: '2026-02-15',
    nextDueDate: '2026-03-21',
    assignedVolunteerLead: 'Elena R.',
    notes: 'Access via township park easement. High water mark flagged on bridge abutment.',
  },
  {
    id: 'CR1',
    name: 'Cruser Brook at Montgomery Crossing',
    waterbody: 'Cruser Brook',
    team: 'Chemical Action Team',
    subteam: 'LaMotte Wet Chemistry',
    frequency: 'Monthly (3rd Weekend)',
    status: 'due_soon',
    lastSampledDate: '2026-02-14',
    nextDueDate: '2026-03-21',
    assignedVolunteerLead: 'Marcus T.',
    notes: 'Wet chemistry titration kit. Remember to email digital PDF sheet to Jian within 24h.',
  },
  {
    id: 'AC1',
    name: 'Assunpink Creek at Mill Hill Park',
    waterbody: 'Assunpink Creek',
    team: 'Chemical Action Team',
    subteam: 'Hanna Meter',
    frequency: 'Monthly (3rd Weekend)',
    status: 'due_soon',
    lastSampledDate: '2026-02-15',
    nextDueDate: '2026-03-21',
    assignedVolunteerLead: 'Priya K.',
    notes: 'Urban site. Check DO probe calibration before departure.',
  },
  {
    id: 'BD1a',
    name: 'Beden Brook downstream of Province Line Rd',
    waterbody: 'Beden Brook',
    team: 'Chemical Action Team',
    subteam: 'Hanna Meter',
    frequency: 'Monthly (3rd Weekend)',
    status: 'overdue',
    lastSampledDate: '2026-01-18',
    nextDueDate: '2026-02-15',
    assignedVolunteerLead: 'Thomas B.',
    notes: 'Missed February cycle due to snow accumulation. Needs sampling as priority.',
  },
  {
    id: '128',
    name: 'Jacobs Creek at Bear Tavern Road',
    waterbody: 'Jacobs Creek',
    team: 'Chemical Action Team',
    subteam: 'LaMotte Wet Chemistry',
    frequency: 'Monthly (3rd Weekend)',
    status: 'completed',
    lastSampledDate: '2026-02-15',
    nextDueDate: '2026-03-21',
    assignedVolunteerLead: 'Arthur W.',
    notes: 'Steep embankment; always sample with a field partner.',
  },

  // BAT Sites (Biological Action Team - Spring 6-Week Window: April 12 – May 23, 2026)
  {
    id: 'SB4',
    name: 'Stony Brook at Watershed Reserve',
    waterbody: 'Stony Brook',
    team: 'Biological Action Team',
    subteam: 'Macroinvertebrates',
    frequency: 'Spring Window (Apr 12 - May 23)',
    status: 'due_soon',
    lastSampledDate: null,
    nextDueDate: '2026-04-18',
    assignedVolunteerLead: 'Hannah L. & Sam G.',
    notes: 'Riffle habitat with cobble substrate. 100-organism subsample required. 95% ethanol fixative.',
  },
  {
    id: 'MB3',
    name: 'Mountain Brook at Hopewell Preserve',
    waterbody: 'Mountain Brook',
    team: 'Biological Action Team',
    subteam: 'Macroinvertebrates',
    frequency: 'Spring Window (Apr 12 - May 23)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-04-25',
    assignedVolunteerLead: 'Robert N.',
    notes: 'Accreditation check needed on Apr 18 before field collection.',
  },
  {
    id: 'AX1',
    name: 'Alexauken Creek at Rocktown-Lambertville Rd',
    waterbody: 'Alexauken Creek',
    team: 'Biological Action Team',
    subteam: 'Macroinvertebrates',
    frequency: 'Spring Window (Apr 12 - May 23)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-05-02',
    assignedVolunteerLead: 'Chloe D.',
    notes: 'High gradient riffles. Wear sturdy chest waders with wading belt.',
  },
  {
    id: 'RO1a',
    name: 'Royce Brook at Auten Road',
    waterbody: 'Royce Brook',
    team: 'Biological Action Team',
    subteam: 'Macroinvertebrates',
    frequency: 'Spring Window (Apr 12 - May 23)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-05-09',
    assignedVolunteerLead: 'Liam C.',
    notes: 'Substrate assessment and EPA Rapid Bioassessment Protocol sheet needed.',
  },

  // BACT Sites (Bacterial Action Team - Summer 2026 Sessions: May 17 - Aug 23)
  {
    id: 'CL2',
    name: 'Carnegie Lake at Princeton Rowing Center',
    waterbody: 'Carnegie Lake',
    team: 'Bacterial Action Team',
    subteam: 'E. coli Bacteria',
    frequency: 'Summer Sundays (Session A)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-05-17',
    assignedVolunteerLead: 'Jessica P.',
    notes: 'Sample 8:00 AM - 12:00 PM Sundays. Deliver on ice (<10°C) to lab by 1:00 PM. Submit online via ArcGIS Survey123.',
  },
  {
    id: 'MR1',
    name: 'Millstone River at Millstone Park',
    waterbody: 'Millstone River',
    team: 'Bacterial Action Team',
    subteam: 'E. coli Bacteria',
    frequency: 'Summer Sundays (Session A)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-05-17',
    assignedVolunteerLead: 'Daniel Z.',
    notes: 'Sterile 120 mL Idexx bottle. Do not rinse container. Preserve sodium thiosulfate tablet.',
  },
  {
    id: 'AWL1',
    name: 'Amwell Lake Boat Launch',
    waterbody: 'Amwell Lake',
    team: 'Bacterial Action Team',
    subteam: 'E. coli Bacteria',
    frequency: 'Summer Sundays (Session B)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-06-21',
    assignedVolunteerLead: 'Karen S.',
    notes: 'Session B starts June 21 after online refresher.',
  },
  {
    id: 'RDP1',
    name: 'Rosedale Lake Beach Area',
    waterbody: 'Rosedale Lake',
    team: 'Bacterial Action Team',
    subteam: 'E. coli Bacteria',
    frequency: 'Summer Sundays (Session A)',
    status: 'not_scheduled',
    lastSampledDate: null,
    nextDueDate: '2026-05-17',
    assignedVolunteerLead: 'Carlos M.',
    notes: 'High recreation area. Priority public health monitoring.',
  }
];

export const INITIAL_EQUIPMENT_CHECKS: EquipmentAndAccreditation[] = [
  {
    id: 'eq-1',
    itemOrRole: 'Hanna Multi-Parameter Meter Kit #04',
    team: 'Chemical Action Team',
    assignedLead: 'Elena R. (Site SB1)',
    status: 'maintenance_required',
    deadline: '2026-03-16 (Q1 Meter Return)',
    details: 'Quarterly maintenance due. Return meter, probes, and DO membrane kit to Watershed lab.'
  },
  {
    id: 'eq-2',
    itemOrRole: 'Hanna Multi-Parameter Meter Kit #09',
    team: 'Chemical Action Team',
    assignedLead: 'Priya K. (Site AC1)',
    status: 'maintenance_required',
    deadline: '2026-03-16 (Q1 Meter Return)',
    details: 'Electrolyte cap refill and pH calibration check scheduled with staff.'
  },
  {
    id: 'eq-3',
    itemOrRole: 'LaMotte Wet Chemistry Kit #02',
    team: 'Chemical Action Team',
    assignedLead: 'Marcus T. (Site CR1)',
    status: 'valid',
    deadline: '2026-10-15 (Annual QA/QC Session)',
    details: 'Reagents inspected Feb 2026. Nitrate and orthophosphate reagents fresh.'
  },
  {
    id: 'eq-4',
    itemOrRole: 'BAT Field Accreditation Renewal (3-Year)',
    team: 'Biological Action Team',
    assignedLead: 'Robert N. (Site MB3)',
    status: 'renewal_due',
    deadline: '2026-04-18 (Accreditation Field Day)',
    details: '3-year accreditation cycle expiring. Field identification exam required on April 18 at 10 AM.'
  },
  {
    id: 'eq-5',
    itemOrRole: 'BAT Sampling Gear & D-Frame Nets',
    team: 'Biological Action Team',
    assignedLead: 'Hannah L. (Site SB4)',
    status: 'valid',
    deadline: '2026-04-11 (Kickoff Day Gear Check)',
    details: '500-micron mesh D-frame net inspected; white sorting trays and forceps ready.'
  },
  {
    id: 'eq-6',
    itemOrRole: 'BACT Sterile Bottle Kit & Cooler Pack',
    team: 'Bacterial Action Team',
    assignedLead: 'Jessica P. (Site CL2)',
    status: 'valid',
    deadline: '2026-05-16 (Session A Prep)',
    details: 'Idexx 120ml sample bottles with sodium thiosulfate distributed at orientation.'
  }
];

export const INITIAL_FORUM_POSTS: ForumPost[] = [
  {
    id: 'post-1',
    title: 'Water level high at Stony Brook Rt 206 after yesterday rain',
    content: 'Just walked past site SB1 this morning (March 5) around 9 AM. The water is running fast and muddy, and the staff gauge is underwater. Reminder to everyone: handbook states if stream depth or velocity looks unsafe, do not attempt to wade in! Let Jian know if we need to postpone our March 21 run.',
    authorName: 'Elena R.',
    authorTeam: 'Chemical Action Team',
    timestamp: 'March 5, 2026 at 9:45 AM',
    tags: ['Chemical Action Team', 'Weather', 'Site access', 'Stony Brook'],
    isPinned: true,
    replies: [
      {
        id: 'reply-1',
        authorName: 'Jian (Coordinator)',
        authorRole: 'StreamWatch Coordinator',
        timestamp: 'March 5, 2026 at 10:15 AM',
        content: 'Thank you for the field report Elena! Excellent reminder. Safety always comes first—never wade into fast-flowing or turbid water above knee height. We will assess conditions again next week before the March 21-22 sampling weekend.'
      },
      {
        id: 'reply-2',
        authorName: 'Arthur W.',
        authorRole: 'CAT Volunteer',
        timestamp: 'March 5, 2026 at 11:20 AM',
        content: 'Jacobs Creek is also up about a foot today. Will keep monitoring the gauge.'
      }
    ]
  },
  {
    id: 'post-2',
    title: 'Quick question on Hanna meter dissolved oxygen membrane calibration',
    content: 'When replacing the electrolyte solution and Teflon membrane on the DO probe for Q1 maintenance, should we calibrate in 100% water-saturated air before or after zero-oxygen solution testing?',
    authorName: 'Priya K.',
    authorTeam: 'Chemical Action Team',
    timestamp: 'March 3, 2026 at 2:30 PM',
    tags: ['Chemical Action Team', 'Equipment', 'Sampling procedures'],
    replies: [
      {
        id: 'reply-3',
        authorName: 'David K.',
        authorRole: 'Senior CAT Volunteer',
        timestamp: 'March 3, 2026 at 3:10 PM',
        content: 'According to Section 4 of the CAT Handbook: fill the membrane cap with electrolyte, eliminate air bubbles, attach to probe, and allow 15 minutes for polarization. Then do the 100% saturation calibration in the moist sponge collar. Jian inspects the zero-DO calibration during the lab maintenance check.'
      }
    ]
  },
  {
    id: 'post-3',
    title: 'BAT Spring 2026: Looking for a sorting partner for Hopewell sites',
    content: 'Hi all! I am gearing up for macroinvertebrate sampling on Mountain Brook during the late April window. Looking for an accredited partner to join me for the 100-organism sorting and epifaunal substrate scoring.',
    authorName: 'Robert N.',
    authorTeam: 'Biological Action Team',
    timestamp: 'March 2, 2026 at 4:15 PM',
    tags: ['Biological Action Team', 'Sampling procedures'],
    replies: [
      {
        id: 'reply-4',
        authorName: 'Chloe D.',
        authorRole: 'BAT Volunteer',
        timestamp: 'March 2, 2026 at 5:00 PM',
        content: 'I would love to partner up Robert! I am attending the Accreditation Field Day on April 18, so late April works perfectly.'
      }
    ]
  },
  {
    id: 'post-4',
    title: 'Carnegie Lake BACT drop-off cooler reminder for Session A',
    content: 'For new bacterial volunteers starting May 17: please remember that all E. coli samples must reach the Watershed Center on ice (<10°C) within 5 hours of collection (between 8am and 1pm). The cooler drop-off bin is right inside the side lab entrance.',
    authorName: 'Jessica P.',
    authorTeam: 'Bacterial Action Team',
    timestamp: 'February 28, 2026 at 1:05 PM',
    tags: ['Bacterial Action Team', 'Carnegie Lake', 'Equipment'],
    replies: []
  }
];

export const FORUM_TAG_OPTIONS = [
  'Chemical Action Team',
  'Biological Action Team',
  'Bacterial Action Team',
  'Site access',
  'Weather',
  'Temperature',
  'Equipment',
  'Sampling procedures',
  'Carnegie Lake',
  'Stony Brook',
  'Millstone River'
];

/**
 * Filter sites based on selected team, status, and search query.
 */
export function filterSites(
  sites: WatershedSite[],
  teamFilter: string,
  statusFilter: string,
  searchQuery: string
): WatershedSite[] {
  return sites.filter((site) => {
    // Team filter
    if (teamFilter !== 'All' && site.team !== teamFilter) {
      return false;
    }

    // Status filter
    if (statusFilter !== 'All' && site.status !== statusFilter) {
      return false;
    }

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchId = site.id.toLowerCase().includes(q);
      const matchName = site.name.toLowerCase().includes(q);
      const matchWaterbody = site.waterbody.toLowerCase().includes(q);
      const matchLead = site.assignedVolunteerLead.toLowerCase().includes(q);
      const matchNotes = site.notes?.toLowerCase().includes(q) ?? false;
      if (!matchId && !matchName && !matchWaterbody && !matchLead && !matchNotes) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Calculate sampling tracker summary metrics
 */
export function calculateSiteMetrics(sites: WatershedSite[]) {
  const total = sites.length;
  const completed = sites.filter((s) => s.status === 'completed').length;
  const dueSoon = sites.filter((s) => s.status === 'due_soon').length;
  const overdue = sites.filter((s) => s.status === 'overdue').length;
  const notScheduled = sites.filter((s) => s.status === 'not_scheduled').length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    dueSoon,
    overdue,
    notScheduled,
    completionPercentage,
  };
}

/**
 * Update a site status and recording info
 */
export function updateSiteStatus(
  sites: WatershedSite[],
  siteId: string,
  newStatus: SamplingStatus,
  sampledDate?: string | null,
  leadName?: string,
  notes?: string
): WatershedSite[] {
  return sites.map((site) => {
    if (site.id === siteId) {
      return {
        ...site,
        status: newStatus,
        lastSampledDate: sampledDate !== undefined ? sampledDate : site.lastSampledDate,
        assignedVolunteerLead:
          leadName !== undefined ? leadName.trim() || 'Unassigned' : site.assignedVolunteerLead,
        notes: notes !== undefined ? notes : site.notes,
      };
    }
    return site;
  });
}

/**
 * Add a new site or rename/update an existing site (Coordinator & Developer management)
 */
export function upsertSite(
  sites: WatershedSite[],
  siteData: WatershedSite,
  originalSiteId?: string
): WatershedSite[] {
  const cleanedNotes = siteData.notes?.trim();
  const normalized: WatershedSite = {
    id: siteData.id.trim(),
    name: siteData.name.trim(),
    waterbody: siteData.waterbody.trim(),
    team: siteData.team,
    frequency: siteData.frequency.trim(),
    status: siteData.status,
    lastSampledDate: siteData.lastSampledDate ?? null,
    nextDueDate: siteData.nextDueDate.trim(),
    assignedVolunteerLead: siteData.assignedVolunteerLead.trim() || 'Unassigned',
    ...(siteData.subteam ? { subteam: siteData.subteam } : {}),
    ...(cleanedNotes ? { notes: cleanedNotes } : {}),
  };

  const targetId = originalSiteId?.trim() || normalized.id;
  const existingIndex = sites.findIndex((s) => s.id === targetId);

  if (existingIndex === -1) {
    // Prevent accidental duplicate ID when creating
    const duplicateIdx = sites.findIndex((s) => s.id === normalized.id);
    if (duplicateIdx !== -1) {
      return sites.map((s, idx) => (idx === duplicateIdx ? normalized : s));
    }
    return [normalized, ...sites];
  }

  return sites
    .filter((s, idx) => idx === existingIndex || s.id !== normalized.id)
    .map((s, idx) => (idx === existingIndex ? normalized : s));
}

/**
 * Delete a site by ID (Coordinator & Developer management)
 */
export function deleteSiteById(sites: WatershedSite[], siteId: string): WatershedSite[] {
  return sites.filter((site) => site.id !== siteId);
}

/**
 * Filter forum posts by team, tag, and search query
 */
export function filterForumPosts(
  posts: ForumPost[],
  teamFilter: string,
  tagFilter: string,
  searchQuery: string
): ForumPost[] {
  return posts.filter((post) => {
    // Team filter
    if (teamFilter !== 'All' && post.authorTeam !== teamFilter) {
      return false;
    }

    // Tag filter
    if (tagFilter !== 'All' && !post.tags.includes(tagFilter)) {
      return false;
    }

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = post.title.toLowerCase().includes(q);
      const matchContent = post.content.toLowerCase().includes(q);
      const matchAuthor = post.authorName.toLowerCase().includes(q);
      const matchTags = post.tags.some((t) => t.toLowerCase().includes(q));
      const matchReplies = post.replies.some(
        (r) => r.content.toLowerCase().includes(q) || r.authorName.toLowerCase().includes(q)
      );

      if (!matchTitle && !matchContent && !matchAuthor && !matchTags && !matchReplies) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Add a new post to the forum
 */
function formatReadableDateTime(date = new Date()): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function parseEpochTimestamp(text?: string, id?: string, idPrefix?: string): number {
  if (id && idPrefix) {
    const match = id.match(new RegExp(`^${idPrefix}-(\\d{10,})`));
    if (match) {
      const ms = Number(match[1]);
      if (!Number.isNaN(ms)) return ms;
    }
  }
  if (text) {
    const cleaned = text.replace(' at ', ' ').replace(' · ', ' ');
    const parsed = Date.parse(cleaned);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (id && idPrefix) {
    const numMatch = id.match(new RegExp(`^${idPrefix}-(\\d+)$`));
    if (numMatch) {
      return Number(numMatch[1]);
    }
  }
  return 0;
}

export function sortAnnouncementsNewestFirst(
  announcements: CoordinatorAnnouncement[]
): CoordinatorAnnouncement[] {
  return [...announcements].sort((a, b) => {
    const timeA = a.createdAt ?? parseEpochTimestamp(a.date, a.id, 'ann');
    const timeB = b.createdAt ?? parseEpochTimestamp(b.date, b.id, 'ann');
    return timeB - timeA;
  });
}

export function sortForumPosts(posts: ForumPost[]): ForumPost[] {
  return [...posts].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    const timeA = a.createdAt ?? parseEpochTimestamp(a.timestamp, a.id, 'post');
    const timeB = b.createdAt ?? parseEpochTimestamp(b.timestamp, b.id, 'post');
    return timeB - timeA;
  });
}

export function sortSitesDeterministically(sites: WatershedSite[]): WatershedSite[] {
  const initialIndex = new Map(INITIAL_SITES.map((s, idx) => [s.id, idx]));
  return [...sites].sort((a, b) => {
    const idxA = initialIndex.get(a.id);
    const idxB = initialIndex.get(b.id);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return 1;
    if (idxB !== undefined) return -1;
    return a.id.localeCompare(b.id);
  });
}

export function createForumPost(
  posts: ForumPost[],
  newPost: {
    title: string;
    content: string;
    authorName: string;
    authorTeam: StreamWatchTeam;
    tags: string[];
  }
): ForumPost[] {
  const now = Date.now();
  const post: ForumPost = {
    id: `post-${now}-${Math.random().toString(36).substring(2, 7)}`,
    title: newPost.title.trim(),
    content: newPost.content.trim(),
    authorName: newPost.authorName.trim() || 'Volunteer',
    authorTeam: newPost.authorTeam,
    timestamp: formatReadableDateTime(new Date(now)),
    createdAt: now,
    tags: newPost.tags,
    replies: [],
  };
  return [post, ...posts];
}

/**
 * Add a reply to a forum post
 */
export function addForumReply(
  posts: ForumPost[],
  postId: string,
  reply: {
    authorName: string;
    authorRole?: string;
    content: string;
  }
): ForumPost[] {
  const now = Date.now();
  const newComment: ForumComment = {
    id: `reply-${now}-${Math.random().toString(36).substring(2, 7)}`,
    authorName: reply.authorName.trim() || 'Volunteer',
    authorRole: reply.authorRole || 'StreamWatch Volunteer',
    timestamp: formatReadableDateTime(new Date(now)),
    content: reply.content.trim(),
  };

  return posts.map((p) => {
    if (p.id === postId) {
      return {
        ...p,
        replies: [...p.replies, newComment],
      };
    }
    return p;
  });
}

/**
 * Flag / report a post for Jian's moderation review
 */
export function flagForumPost(
  posts: ForumPost[],
  postId: string,
  reason: string
): ForumPost[] {
  return posts.map((p) => {
    if (p.id === postId) {
      return {
        ...p,
        isFlagged: true,
        flagReason: reason || 'Flagged by volunteer for coordinator review',
      };
    }
    return p;
  });
}

/**
 * Moderator action: remove or unflag post
 */
export function deleteForumPost(posts: ForumPost[], postId: string): ForumPost[] {
  return posts.filter((p) => p.id !== postId);
}

export function dismissPostFlag(posts: ForumPost[], postId: string): ForumPost[] {
  return posts.map((p) => {
    if (p.id === postId) {
      const { flagReason: _removed, ...rest } = p;
      return {
        ...rest,
        isFlagged: false,
      };
    }
    return p;
  });
}
