/**
 * Leadnator — per-module sub-navigation (mirrors the web Sidebar SECTIONS).
 * Shown in the header hamburger drawer for the active module.
 * `icon` is a Feather icon name (rendered via FeatherIcon).
 */

export type SubItem = { to: string; label: string; icon: string };
export type Section = { title: string; items: SubItem[] };

export const SECTIONS: Record<string, Section> = {
  home: {
    title: 'Dashboard',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'activity', label: 'Recent activity', icon: 'activity' },
      { to: 'analytics', label: 'Analytics', icon: 'pie-chart' },
      { to: 'reports', label: 'Reports', icon: 'bar-chart-2' },
      { to: 'exports', label: 'Exports', icon: 'file-text' },
    ],
  },
  leads: {
    title: 'Leads',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'all', label: 'All leads', icon: 'users' },
      { to: 'conversations', label: 'Conversations', icon: 'message-circle' },
      { to: 'pipeline', label: 'Pipeline (Kanban)', icon: 'layers' },
      { to: 'funnel', label: 'Funnel', icon: 'pie-chart' },
      { to: 'meta-forms', label: 'Meta Form leads', icon: 'target' },
      { to: 'automation', label: 'Automation', icon: 'zap' },
      { to: 'import', label: 'Import CSV', icon: 'upload' },
      { to: 'sources', label: 'Sources', icon: 'filter' },
      { to: 'tags', label: 'Tags & lists', icon: 'tag' },
      { to: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
  meta: {
    title: 'Meta Ads',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'account-info', label: 'Account info', icon: 'info' },
      { to: 'campaigns', label: 'Campaigns', icon: 'target' },
      { to: 'create', label: 'Create campaign', icon: 'plus' },
      { to: 'analytics', label: 'Analytics', icon: 'pie-chart' },
      { to: 'forms', label: 'Lead forms', icon: 'file-text' },
      { to: 'accounts', label: 'Ad accounts', icon: 'credit-card' },
      { to: 'audiences', label: 'Audiences', icon: 'users' },
      { to: 'pixels', label: 'Pixels', icon: 'code' },
    ],
  },
  instagram: {
    title: 'Instagram',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'inbox', label: 'DM Inbox', icon: 'inbox' },
      { to: 'comments', label: 'Comments', icon: 'message-circle' },
      { to: 'automation', label: 'Automation', icon: 'zap' },
      { to: 'content', label: 'Content', icon: 'image' },
      { to: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
      { to: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
  whatsapp: {
    title: 'WhatsApp Marketing',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'broadcasts', label: 'Broadcasts', icon: 'send' },
      { to: 'templates', label: 'Templates', icon: 'layers' },
      { to: 'inbox', label: 'Inbox', icon: 'inbox' },
      { to: 'automation', label: 'Automation', icon: 'zap' },
      { to: 'contacts', label: 'Contacts', icon: 'message-circle' },
      { to: 'chatbot', label: 'Chatbot', icon: 'cpu' },
      { to: 'ice-breakers', label: 'Ice Breakers', icon: 'message-square' },
      { to: 'analytics', label: 'Analytics & Reports', icon: 'bar-chart-2' },
      { to: 'forms', label: 'Forms', icon: 'file-text' },
      { to: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
  email: {
    title: 'Email Marketing',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'inbox', label: 'Inbox', icon: 'inbox' },
      { to: 'campaigns', label: 'Campaigns', icon: 'mail' },
      { to: 'create', label: 'Create campaign', icon: 'edit' },
      { to: 'templates', label: 'Templates', icon: 'layers' },
      { to: 'automation', label: 'Automation', icon: 'zap' },
      { to: 'subscribers', label: 'Subscribers', icon: 'user-check' },
      { to: 'analytics', label: 'Analytics', icon: 'pie-chart' },
      { to: 'signature', label: 'Signature', icon: 'edit' },
      { to: 'config', label: 'Domain config', icon: 'settings' },
    ],
  },
  integrations: {
    title: 'Integrations',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'browse', label: 'Browse all', icon: 'grid' },
      { to: 'connected', label: 'Connected', icon: 'check-circle' },
      { to: 'webhooks', label: 'Webhooks', icon: 'link' },
      { to: 'zapier', label: 'Zapier & Make', icon: 'zap' },
      { to: 'custom', label: 'Custom integrations', icon: 'tool' },
    ],
  },
  storage: {
    title: 'File Storage',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'browse', label: 'My files', icon: 'folder' },
      { to: 'recent', label: 'Recent', icon: 'clock' },
      { to: 'shared', label: 'Shared with me', icon: 'users' },
      { to: 'trash', label: 'Trash', icon: 'trash-2' },
      { to: 'upload', label: 'Upload', icon: 'upload' },
      { to: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
  autopilot: {
    title: 'Autopilot',
    items: [
      { to: 'overview', label: 'Overview', icon: 'cpu' },
      { to: 'flows', label: 'Automations', icon: 'zap' },
      { to: 'webhooks', label: 'Webhooks', icon: 'link' },
    ],
  },
  tools: {
    title: 'Free Tools',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'ai-ad-copy', label: '✨ AI Ad copy', icon: 'target' },
      { to: 'ai-email', label: '✨ AI Email writer', icon: 'mail' },
      { to: 'ai-rewriter', label: '✨ AI Rewriter', icon: 'edit' },
      { to: 'ai-translator', label: '✨ AI Translator', icon: 'globe' },
      { to: 'ai-hashtags', label: '✨ AI Hashtag gen', icon: 'hash' },
      { to: 'ai-lead-score', label: '✨ AI Lead scorer', icon: 'trending-up' },
      { to: 'form', label: 'Form generator', icon: 'file-text' },
      { to: 'invoice', label: 'Invoice generator', icon: 'file' },
      { to: 'utm', label: 'UTM builder', icon: 'link' },
      { to: 'shortener', label: 'Link shortener', icon: 'zap' },
      { to: 'qr', label: 'QR code generator', icon: 'grid' },
      { to: 'validator', label: 'Email validator', icon: 'check-circle' },
      { to: 'password', label: 'Password generator', icon: 'lock' },
      { to: 'roi', label: 'ROI calculator', icon: 'bar-chart-2' },
    ],
  },
  calendar: {
    title: 'Calendar',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'month', label: 'Month view', icon: 'grid' },
      { to: 'week', label: 'Week view', icon: 'layers' },
      { to: 'agenda', label: 'Agenda', icon: 'file-text' },
      { to: 'upcoming', label: 'Upcoming', icon: 'clock' },
      { to: 'create', label: 'Create event', icon: 'plus' },
      { to: 'availability', label: 'Availability', icon: 'check-circle' },
      { to: 'booking', label: 'Booking links', icon: 'link' },
    ],
  },
  pricing: {
    title: 'Pricing & Billing',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'plans', label: 'Plans', icon: 'award' },
      { to: 'current', label: 'Current subscription', icon: 'star' },
      { to: 'invoices', label: 'Invoices', icon: 'file-text' },
      { to: 'payment', label: 'Payment methods', icon: 'credit-card' },
      { to: 'history', label: 'Billing history', icon: 'clock' },
    ],
  },
  support: {
    title: 'Support',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'tickets', label: 'My tickets', icon: 'life-buoy' },
      { to: 'new', label: 'New ticket', icon: 'plus' },
      { to: 'faq', label: 'FAQs', icon: 'help-circle' },
      { to: 'docs', label: 'Documentation', icon: 'book-open' },
      { to: 'chat', label: 'Live chat', icon: 'message-square' },
    ],
  },
  settings: {
    title: 'Settings',
    items: [
      { to: 'overview', label: 'Overview', icon: 'home' },
      { to: 'info', label: 'Profile info', icon: 'user' },
      { to: 'account', label: 'Account settings', icon: 'settings' },
      { to: 'password', label: 'Password & security', icon: 'lock' },
      { to: 'notifications', label: 'Notifications', icon: 'bell' },
      { to: 'sms', label: 'SMS settings', icon: 'message-square' },
      { to: 'api', label: 'API keys', icon: 'key' },
      { to: 'team', label: 'Team members', icon: 'shield' },
    ],
  },
};

export function getSection(key: string): Section {
  return SECTIONS[key] || SECTIONS.home;
}
