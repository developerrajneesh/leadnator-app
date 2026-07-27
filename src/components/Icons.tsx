/**
 * Leadnator — icon set backed by react-native-vector-icons.
 * Line icons use Feather (matches the web's react-icons/fi);
 * brand marks use FontAwesome5 brands.
 * The exported component names/props are kept stable so screens don't change.
 */

import React from 'react';
import Feather from 'react-native-vector-icons/Feather';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

type IconProps = {
  size?: number;
  color?: string;
};

const feather =
  (name: string) =>
  ({ size = 24, color = '#0F172A' }: IconProps) =>
    <Feather name={name} size={size} color={color} />;

const brand =
  (name: string) =>
  ({ size = 24, color = '#0F172A' }: IconProps) =>
    <FontAwesome5 name={name} size={size} color={color} brand />;

// Generic Feather icon by name (for dynamic route lists).
export function FeatherIcon({
  name,
  size = 22,
  color = '#0F172A',
}: IconProps & { name: string }) {
  return <Feather name={name} size={size} color={color} />;
}

// Navigation / UI
export const HomeIcon = feather('home');
export const LeadsIcon = feather('users');
export const ChatIcon = feather('message-circle');
export const CalendarIcon = feather('calendar');
export const StatsIcon = feather('bar-chart-2');
export const BellIcon = feather('bell');
export const SearchIcon = feather('search');
export const PlusIcon = feather('plus');
export const ChevronRight = feather('chevron-right');
export const TrendUpIcon = feather('trending-up');
export const CloseIcon = feather('x');

// Modules
export const GridIcon = feather('grid');
export const MailIcon = feather('mail');
export const FolderIcon = feather('folder');
export const CpuIcon = feather('cpu');
export const ToolIcon = feather('tool');
export const StarIcon = feather('star');
export const LifeBuoyIcon = feather('life-buoy');
export const SettingsIcon = feather('settings');

// Auth / forms
export const EyeIcon = feather('eye');
export const EyeOffIcon = feather('eye-off');
export const LockIcon = feather('lock');
export const UserIcon = feather('user');
export const PhoneIcon = feather('phone');
export const ArrowLeftIcon = feather('arrow-left');
export const CheckIcon = feather('check');
export const CheckCircleIcon = feather('check-circle');
export const AlertIcon = feather('alert-circle');
export const MenuIcon = feather('menu');
export const LogOutIcon = feather('log-out');

// Brand marks
export const WhatsAppIcon = brand('whatsapp');
export const InstagramIcon = brand('instagram');
export const MetaIcon = brand('facebook');
