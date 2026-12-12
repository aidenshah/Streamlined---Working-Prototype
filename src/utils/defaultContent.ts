import { SiteContentBlocks } from '../types.ts';

export interface ContentBlockMeta {
  key: string;
  category: 'Header & Global' | 'Volunteer Tracking' | 'Discussion Forum' | 'Data Upload' | 'Chatbot' | 'Footer';
  label: string;
  description: string;
  isMultiline?: boolean;
}

export const DEFAULT_SITE_CONTENT: SiteContentBlocks = {
  // 1. Header & Global
  header_title: 'StreamWatch Volunteer Hub',
  header_subtitle: 'The Watershed Institute · Water Monitoring',
  header_org_name: 'The Watershed Institute',
  header_season: '2026 Season',
  safety_rule_banner: 'Safety Rule #1: Never enter icy, flooded, or fast-moving water. Contact Jian if conditions feel unsafe.',

  // 2. Volunteer Tracking
  tracking_title: 'Sampling Tracker',
  tracking_subtitle: 'Check site schedules, see due dates, and log your samples.',
  tracking_equipment_title: 'Equipment & Accreditation',
  tracking_equipment_subtitle: 'Meter return dates, gear checks, and volunteer certifications.',
  tracking_next_deadline_badge: 'Next Due: March 16 (Meter Return)',
  tracking_selfcheck_title: 'Find My Sites',
  tracking_selfcheck_subtitle: 'Type your first name to see your assigned sites and gear.',

  // 3. Discussion Forum
  forum_title: 'Volunteer Forum',
  forum_subtitle: 'Ask questions, share stream updates, and connect with Jian.',
  forum_safety_notice: 'Urgent safety issue? Do not wait for a forum reply—call or email Jian Smith right away.',

  // 4. Data Upload Module & Team Protocols
  upload_title: 'Submit Field Data',
  upload_subtitle: 'Pick your team below to open the online form or download field sheets.',

  // Team 1: BACT
  upload_bact_title: 'Bacterial Team (BACT)',
  upload_bact_desc: 'Summer Sunday sampling. Submit observations online the same day.',
  upload_bact_rules_heading: 'Lab Drop-Off Rules:',
  upload_bact_rule1: 'Submit the online form on the same Sunday.',
  upload_bact_rule2: 'Bring chilled bottle on ice to the lab by 1:00 PM.',
  upload_bact_rule3: 'Drop off within 5 hours of collection.',
  upload_bact_button_text: 'Open Online Form',

  // Team 2: CAT
  upload_cat_title: 'Chemical Team (CAT)',
  upload_cat_desc: 'Monthly testing. Email your PDF sheet or drop off paper sheets at the lab.',
  upload_cat_subteam_a_title: 'Wet Chemistry Team',
  upload_cat_subteam_a_desc: 'Fill out the PDF sheet and email it to Jian within 24 hours.',
  upload_cat_subteam_b_title: 'Hanna Meter Team',
  upload_cat_subteam_b_desc: 'Drop off paper sheets and sample bottles at the Watershed Center.',
  upload_cat_meter_deadlines: 'Meter returns: Mar 16, Jun 22, Sep 21, Dec 21.',

  // Team 3: BAT
  upload_bat_title: 'Biological Team (BAT)',
  upload_bat_desc: 'Spring sampling. Print a field sheet below and bring paper forms to the lab.',
  upload_bat_sheets_heading: 'Blank Field Sheets (PDF):',
  upload_bat_sheet1_title: 'Habitat & Macro Data Sheet',
  upload_bat_sheet1_desc: 'Main 2-page sheet for stream reach, depth, and macros.',
  upload_bat_sheet2_title: 'High Gradient Assessment',
  upload_bat_sheet2_desc: 'For rocky, fast-flowing streams.',
  upload_bat_sheet3_title: 'Low Gradient Assessment',
  upload_bat_sheet3_desc: 'For slow-moving, sandy, or muddy streams.',
  upload_bat_dropoff_checklist_title: 'Drop-Off Checklist:',
  upload_bat_dropoff_item1: 'Completed paper data sheet in pencil.',
  upload_bat_dropoff_item2: '100-organism jar in 95% ethanol with pencil label.',
  upload_bat_dropoff_item3: 'Deliver to Watershed Center (Apr 12 – May 23, 2026).',

  // Lab Drop-off Instructions Box
  upload_lab_heading: 'Watershed Center Lab Drop-Off',
  upload_lab_location: '31 Titus Mill Rd, Pennington, NJ 08534 (Side lab entrance by the pond).',
  upload_lab_hours: 'Mon – Fri: 9:00 AM – 5:00 PM · Sunday BACT Coolers: 8:00 AM – 1:00 PM.',
  upload_coordinator_contact: 'Jian Smith · jsmith@thewatershed.org · (609) 737-3735',

  // 5. Chatbot Module
  chatbot_title: 'StreamWatch Help Chat',
  chatbot_subtitle: 'Ask quick questions about sampling steps, gear, or safety.',
  chatbot_safety_notice: 'Safety First: Never enter high, fast, or icy water. Contact Jian right away.',

  // 6. Footer
  footer_org_name: 'The Watershed Institute · StreamWatch',
  footer_mission: 'Keeping central New Jersey water clean, safe, and healthy since 1949.',
  footer_address: '31 Titus Mill Road, Pennington, NJ 08534',
  footer_coordinator_name: 'Jian Smith',
  footer_coordinator_email: 'jsmith@thewatershed.org',
  footer_coordinator_phone: '(609) 737-3735',
  footer_safety_rule: '"No sample is worth an injury." Cancel if water is unsafe and contact Jian.',
  footer_copyright: '© 2026 The Watershed Institute · StreamWatch'
};

export const CONTENT_BLOCK_METADATA: ContentBlockMeta[] = [
  // Header
  { key: 'header_title', category: 'Header & Global', label: 'Main Website Title', description: 'Top primary website header' },
  { key: 'header_subtitle', category: 'Header & Global', label: 'Website Subtitle', description: 'Under header brand name' },
  { key: 'header_season', category: 'Header & Global', label: 'Season Tag', description: 'Season identifier in top bar' },
  { key: 'safety_rule_banner', category: 'Header & Global', label: 'Safety Banner Notice', description: 'Global safety rule notice banner', isMultiline: true },

  // Tracking
  { key: 'tracking_title', category: 'Volunteer Tracking', label: 'Tracking Header', description: 'Primary volunteer tracker title' },
  { key: 'tracking_subtitle', category: 'Volunteer Tracking', label: 'Tracking Subtitle', description: 'Subheading for stream sampling schedules' },
  { key: 'tracking_equipment_title', category: 'Volunteer Tracking', label: 'Equipment Schedule Title', description: 'Equipment maintenance heading' },
  { key: 'tracking_equipment_subtitle', category: 'Volunteer Tracking', label: 'Equipment Schedule Subtitle', description: 'Equipment section description', isMultiline: true },
  { key: 'tracking_next_deadline_badge', category: 'Volunteer Tracking', label: 'Next Major Deadline Badge', description: 'Top callout badge in equipment schedule' },
  { key: 'tracking_selfcheck_title', category: 'Volunteer Tracking', label: 'Volunteer Lookup Title', description: 'Self-check accreditation lookup header' },
  { key: 'tracking_selfcheck_subtitle', category: 'Volunteer Tracking', label: 'Volunteer Lookup Subtitle', description: 'Instructions for looking up assignments', isMultiline: true },

  // Forum
  { key: 'forum_title', category: 'Discussion Forum', label: 'Forum Title', description: 'Discussion board title' },
  { key: 'forum_subtitle', category: 'Discussion Forum', label: 'Forum Subtitle', description: 'Discussion board description' },
  { key: 'forum_safety_notice', category: 'Discussion Forum', label: 'Forum Safety Callout', description: 'Emergency / urgent safety warning on forum', isMultiline: true },

  // Upload
  { key: 'upload_title', category: 'Data Upload', label: 'Data Upload Title', description: 'Data upload module header' },
  { key: 'upload_subtitle', category: 'Data Upload', label: 'Data Upload Subtitle', description: 'Submission gateway introduction', isMultiline: true },
  { key: 'upload_bact_title', category: 'Data Upload', label: 'BACT Team Title', description: 'Team 1 header' },
  { key: 'upload_bact_desc', category: 'Data Upload', label: 'BACT Description', description: 'Team 1 description', isMultiline: true },
  { key: 'upload_bact_rule1', category: 'Data Upload', label: 'BACT Rule 1 (Submission Day)', description: 'Sunday upload rule' },
  { key: 'upload_bact_rule2', category: 'Data Upload', label: 'BACT Rule 2 (Lab Cutoff Time)', description: '1:00 PM chilled sample rule' },
  { key: 'upload_bact_rule3', category: 'Data Upload', label: 'BACT Rule 3 (Holding Time)', description: '5-hour max holding time rule' },
  { key: 'upload_cat_title', category: 'Data Upload', label: 'CAT Team Title', description: 'Team 2 header' },
  { key: 'upload_cat_desc', category: 'Data Upload', label: 'CAT Team Description', description: 'Chemical monitoring overview', isMultiline: true },
  { key: 'upload_cat_subteam_a_desc', category: 'Data Upload', label: 'CAT Wet Chemistry Protocol', description: 'Email form protocol', isMultiline: true },
  { key: 'upload_cat_subteam_b_desc', category: 'Data Upload', label: 'CAT Hanna Meter Protocol', description: 'Hard copy in-person drop-off protocol', isMultiline: true },
  { key: 'upload_cat_meter_deadlines', category: 'Data Upload', label: 'CAT Quarterly Return Dates', description: 'Hanna meter return schedule' },
  { key: 'upload_bat_title', category: 'Data Upload', label: 'BAT Team Title', description: 'Team 3 header' },
  { key: 'upload_bat_desc', category: 'Data Upload', label: 'BAT Team Description', description: 'Macroinvertebrate protocol overview', isMultiline: true },
  { key: 'upload_bat_dropoff_item3', category: 'Data Upload', label: 'BAT Spring Window Dates', description: 'Spring window delivery dates' },
  { key: 'upload_lab_location', category: 'Data Upload', label: 'Lab Physical Location', description: 'Watershed Center drop-off entrance' },
  { key: 'upload_lab_hours', category: 'Data Upload', label: 'Lab Operating Hours', description: 'Drop-off hours and cooler access' },
  { key: 'upload_coordinator_contact', category: 'Data Upload', label: 'Coordinator Contact String', description: 'Jian Smith email and phone' },

  // Chatbot
  { key: 'chatbot_title', category: 'Chatbot', label: 'Chatbot Title', description: 'Gemini assistant header' },
  { key: 'chatbot_subtitle', category: 'Chatbot', label: 'Chatbot Subtitle', description: 'Assistant handbook knowledge scope' },
  { key: 'chatbot_safety_notice', category: 'Chatbot', label: 'Chatbot Safety Disclaimer', description: 'Safety warning banner above chat', isMultiline: true },

  // Footer
  { key: 'footer_org_name', category: 'Footer', label: 'Footer Organization Name', description: 'Footer branding title' },
  { key: 'footer_mission', category: 'Footer', label: 'Footer Mission Statement', description: 'Footer historical mission text', isMultiline: true },
  { key: 'footer_address', category: 'Footer', label: 'Footer Physical Address', description: 'Footer center address' },
  { key: 'footer_safety_rule', category: 'Footer', label: 'Footer Safety Rule #1', description: 'Safety rule quote in footer', isMultiline: true },
  { key: 'footer_copyright', category: 'Footer', label: 'Footer Copyright', description: 'Footer copyright and QAPP note' }
];
