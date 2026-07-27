/**
 * Leadnator — module/tab registry (mirrors the web MobileTabBar).
 */

import type React from 'react';
import {
  CalendarIcon,
  CpuIcon,
  FolderIcon,
  GridIcon,
  HomeIcon,
  InstagramIcon,
  LeadsIcon,
  LifeBuoyIcon,
  MailIcon,
  MetaIcon,
  SettingsIcon,
  StarIcon,
  ToolIcon,
  WhatsAppIcon,
} from './components/Icons';

export type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

export type Module = {
  key: string;
  label: string;
  icon: IconCmp;
  brand: string;
  blurb: string;
};

export const MODULES: Module[] = [
  { key: 'home', label: 'Home', icon: HomeIcon, brand: '#16A34A', blurb: 'Your daily pipeline at a glance.' },
  { key: 'leads', label: 'Leads', icon: LeadsIcon, brand: '#6366F1', blurb: 'Manage, filter and follow up on every lead.' },
  { key: 'meta', label: 'Meta Ads', icon: MetaIcon, brand: '#1877F2', blurb: 'Track Facebook & Instagram ad campaigns.' },
  { key: 'instagram', label: 'Instagram', icon: InstagramIcon, brand: '#E1306C', blurb: 'Capture and reply to Instagram DMs.' },
  { key: 'whatsapp', label: 'WhatsApp', icon: WhatsAppIcon, brand: '#25D366', blurb: 'Chat, broadcast and automate on WhatsApp.' },
  { key: 'email', label: 'Email', icon: MailIcon, brand: '#EA4335', blurb: 'Send campaigns and nurture sequences.' },
  { key: 'integrations', label: 'Integrations', icon: GridIcon, brand: '#06B6D4', blurb: 'Connect your favourite tools and CRMs.' },
  { key: 'storage', label: 'Storage', icon: FolderIcon, brand: '#EAB308', blurb: 'Files, media and shared assets.' },
  { key: 'autopilot', label: 'Autopilot', icon: CpuIcon, brand: '#7C3AED', blurb: 'AI automations that work while you sleep.' },
  { key: 'tools', label: 'Tools', icon: ToolIcon, brand: '#F97316', blurb: 'Handy utilities to speed up your workflow.' },
  { key: 'calendar', label: 'Calendar', icon: CalendarIcon, brand: '#4285F4', blurb: 'Appointments and AI-booked meetings.' },
  { key: 'pricing', label: 'Pricing', icon: StarIcon, brand: '#F59E0B', blurb: 'Plans, upgrades and billing.' },
  { key: 'support', label: 'Support', icon: LifeBuoyIcon, brand: '#EF4444', blurb: 'Help centre and live assistance.' },
  { key: 'settings', label: 'Settings', icon: SettingsIcon, brand: '#64748B', blurb: 'Workspace, team and preferences.' },
];

export const PRIMARY_KEYS = ['home', 'leads', 'whatsapp', 'autopilot'];

export function getModule(key: string): Module | undefined {
  return MODULES.find(m => m.key === key);
}
