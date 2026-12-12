import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_SITES,
  INITIAL_FORUM_POSTS,
  INITIAL_ANNOUNCEMENTS,
  filterSites,
  calculateSiteMetrics,
  updateSiteStatus,
  upsertSite,
  deleteSiteById,
  filterForumPosts,
  createForumPost,
  addForumReply,
  flagForumPost,
  deleteForumPost,
  dismissPostFlag,
  sortAnnouncementsNewestFirst,
  sortForumPosts,
  sortSitesDeterministically,
} from './dashboardLogic.ts';

test('calculateSiteMetrics correctly tallies completed, due soon, overdue and percentage', () => {
  const metrics = calculateSiteMetrics(INITIAL_SITES);
  assert.equal(metrics.total, INITIAL_SITES.length);
  assert.ok(metrics.completed >= 1);
  assert.ok(metrics.dueSoon >= 1);
  assert.ok(metrics.overdue >= 1);
  assert.ok(metrics.completionPercentage >= 0 && metrics.completionPercentage <= 100);
});

test('filterSites filters by team properly', () => {
  const catOnly = filterSites(INITIAL_SITES, 'Chemical Action Team', 'All', '');
  assert.ok(catOnly.length > 0);
  for (const s of catOnly) {
    assert.equal(s.team, 'Chemical Action Team');
  }

  const batOnly = filterSites(INITIAL_SITES, 'Biological Action Team', 'All', '');
  assert.ok(batOnly.length > 0);
  for (const s of batOnly) {
    assert.equal(s.team, 'Biological Action Team');
  }
});

test('filterSites filters by status and text query', () => {
  const overdueOnly = filterSites(INITIAL_SITES, 'All', 'overdue', '');
  for (const s of overdueOnly) {
    assert.equal(s.status, 'overdue');
  }

  const querySearch = filterSites(INITIAL_SITES, 'All', 'All', 'Stony');
  assert.ok(querySearch.length >= 1);
  for (const s of querySearch) {
    const text = (s.name + s.waterbody).toLowerCase();
    assert.ok(text.includes('stony'));
  }
});

test('updateSiteStatus updates status, sample date, and notes', () => {
  const updated = updateSiteStatus(INITIAL_SITES, 'BD1a', 'completed', '2026-03-07', 'Thomas B.', 'Sample collected on makeup date');
  const site = updated.find((s) => s.id === 'BD1a');
  assert.ok(site);
  assert.equal(site.status, 'completed');
  assert.equal(site.lastSampledDate, '2026-03-07');
  assert.equal(site.notes, 'Sample collected on makeup date');
});

test('upsertSite creates, edits, and renames sites cleanly', () => {
  const created = upsertSite(INITIAL_SITES, {
    id: 'MR9',
    name: 'Millstone River at Blackwells Mills',
    waterbody: 'Millstone River',
    team: 'Chemical Action Team',
    subteam: 'Hanna Meter',
    frequency: 'Monthly (3rd Weekend)',
    status: 'due_soon',
    lastSampledDate: null,
    nextDueDate: '2026-04-18',
    assignedVolunteerLead: 'Sam R.',
    notes: 'Park near canal lot.',
  });
  assert.equal(created.length, INITIAL_SITES.length + 1);
  assert.equal(created[0].id, 'MR9');

  const renamed = upsertSite(
    created,
    {
      ...created[0],
      id: 'MR10',
      name: 'Millstone River at Griggstown',
      assignedVolunteerLead: '',
    },
    'MR9'
  );
  assert.equal(renamed.length, created.length);
  assert.ok(!renamed.some((s) => s.id === 'MR9'));
  const target = renamed.find((s) => s.id === 'MR10');
  assert.ok(target);
  assert.equal(target.name, 'Millstone River at Griggstown');
  assert.equal(target.assignedVolunteerLead, 'Unassigned');
});

test('deleteSiteById removes only the matching site', () => {
  const afterDelete = deleteSiteById(INITIAL_SITES, 'SB1');
  assert.equal(afterDelete.length, INITIAL_SITES.length - 1);
  assert.ok(!afterDelete.some((s) => s.id === 'SB1'));
});

test('filterForumPosts filters by tag and search query', () => {
  const weatherPosts = filterForumPosts(INITIAL_FORUM_POSTS, 'All', 'Weather', '');
  assert.ok(weatherPosts.length >= 1);
  for (const p of weatherPosts) {
    assert.ok(p.tags.includes('Weather'));
  }

  const queryResult = filterForumPosts(INITIAL_FORUM_POSTS, 'All', 'All', 'dissolved oxygen');
  assert.ok(queryResult.length >= 1);
});

test('createForumPost adds a new post to the top with createdAt', () => {
  const newPost = {
    title: 'New bridge construction near Millstone',
    content: 'Check for sediment runoff next week.',
    authorName: 'Alex H.',
    authorTeam: 'Chemical Action Team' as const,
    tags: ['Site access', 'Millstone River'],
  };

  const updatedPosts = createForumPost(INITIAL_FORUM_POSTS, newPost);
  assert.equal(updatedPosts.length, INITIAL_FORUM_POSTS.length + 1);
  assert.equal(updatedPosts[0].title, 'New bridge construction near Millstone');
  assert.equal(updatedPosts[0].authorName, 'Alex H.');
  assert.equal(typeof updatedPosts[0].createdAt, 'number');
});

test('addForumReply adds comment to designated post', () => {
  const updated = addForumReply(INITIAL_FORUM_POSTS, 'post-4', {
    authorName: 'Volunteer Dan',
    authorRole: 'BACT Volunteer',
    content: 'Got it, bringing ice packs!',
  });

  const post4 = updated.find((p) => p.id === 'post-4');
  assert.ok(post4);
  assert.equal(post4.replies.length, 1);
  assert.equal(post4.replies[0].authorName, 'Volunteer Dan');
});

test('flagForumPost, dismissPostFlag, and deleteForumPost moderate posts without undefined fields', () => {
  const flagged = flagForumPost(INITIAL_FORUM_POSTS, 'post-2', 'Suspected spam or incorrect procedure');
  const post2 = flagged.find((p) => p.id === 'post-2');
  assert.ok(post2?.isFlagged);
  assert.equal(post2.flagReason, 'Suspected spam or incorrect procedure');

  const dismissed = dismissPostFlag(flagged, 'post-2');
  const post2Dismissed = dismissed.find((p) => p.id === 'post-2');
  assert.equal(post2Dismissed?.isFlagged, false);
  assert.equal('flagReason' in (post2Dismissed || {}), false);

  const deleted = deleteForumPost(dismissed, 'post-2');
  assert.ok(!deleted.some((p) => p.id === 'post-2'));
});

test('sortAnnouncementsNewestFirst keeps newly posted announcements above ann-1', () => {
  const newest = {
    id: `ann-${Date.now()}`,
    title: 'Latest Rain Alert',
    message: 'Streams are elevated.',
    date: 'Mar 6, 2026',
    createdAt: Date.now(),
    priority: 'urgent' as const,
    author: 'Jian Smith',
    active: true,
  };
  const sorted = sortAnnouncementsNewestFirst([...INITIAL_ANNOUNCEMENTS, newest]);
  assert.equal(sorted[0].id, newest.id);
});

test('sortForumPosts keeps pinned posts first and new posts above older unpinned posts', () => {
  const withNew = createForumPost(INITIAL_FORUM_POSTS, {
    title: 'Fresh Update',
    content: 'Just checked water gauge.',
    authorName: 'Sam',
    authorTeam: 'Chemical Action Team',
    tags: ['Weather'],
  });
  const sorted = sortForumPosts([...withNew].reverse());
  assert.equal(sorted[0].isPinned, true);
  assert.equal(sorted[1].title, 'Fresh Update');
});

test('sortSitesDeterministically places custom sites first and preserves initial order', () => {
  const custom = upsertSite(INITIAL_SITES, {
    id: 'ZZ9',
    name: 'Custom Site',
    waterbody: 'Test Creek',
    team: 'Chemical Action Team',
    frequency: 'Monthly',
    status: 'due_soon',
    lastSampledDate: null,
    nextDueDate: '2026-05-01',
    assignedVolunteerLead: 'Alex',
  });
  const sorted = sortSitesDeterministically([...custom].reverse());
  assert.equal(sorted[0].id, 'ZZ9');
  assert.equal(sorted[1].id, INITIAL_SITES[0].id);
});
