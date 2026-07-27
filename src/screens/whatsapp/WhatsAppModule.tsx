/**
 * Leadnator — WhatsApp module router.
 * Maps the active sub-route (from the header drawer / SECTIONS) to a screen.
 */

import React from 'react';
import WaOverviewScreen from './Overview';
import WaBroadcastsScreen from './Broadcasts';
import WaTemplatesScreen from './Templates';
import WaInboxScreen from './Inbox';
import WaAutomationScreen from './Automation';
import WaContactsScreen from './Contacts';
import WaChatbotScreen from './Chatbot';
import WaIceBreakersScreen from './IceBreakers';
import WaAnalyticsScreen from './Analytics';
import WaFormsScreen from './Forms';
import WaSettingsScreen from './Settings';

export default function WhatsAppModule({ sub }: { sub: string | null }) {
  switch (sub) {
    case 'broadcasts':
      return <WaBroadcastsScreen />;
    case 'templates':
      return <WaTemplatesScreen />;
    case 'inbox':
      return <WaInboxScreen />;
    case 'automation':
      return <WaAutomationScreen />;
    case 'contacts':
      return <WaContactsScreen />;
    case 'chatbot':
      return <WaChatbotScreen />;
    case 'ice-breakers':
      return <WaIceBreakersScreen />;
    case 'analytics':
      return <WaAnalyticsScreen />;
    case 'forms':
      return <WaFormsScreen />;
    case 'settings':
      return <WaSettingsScreen />;
    case 'overview':
    default:
      return <WaOverviewScreen />;
  }
}
