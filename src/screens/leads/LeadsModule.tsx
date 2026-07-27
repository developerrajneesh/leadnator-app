/**
 * Leadnator — Leads module router. Maps the active sub-route to a screen.
 */

import React from 'react';
import LeadsOverviewScreen from './Overview';
import LeadsAllScreen from './AllLeads';
import LeadsConversationsScreen from './Conversations';
import LeadsPipelineScreen from './Pipeline';
import LeadsFunnelScreen from './Funnel';
import LeadsMetaFormsScreen from './MetaForms';
import LeadsAutomationScreen from './Automation';
import LeadsImportScreen from './Import';
import LeadsSourcesScreen from './Sources';
import LeadsTagsScreen from './Tags';
import LeadsSettingsScreen from './Settings';

export default function LeadsModule({ sub }: { sub: string | null }) {
  switch (sub) {
    case 'all':
      return <LeadsAllScreen />;
    case 'conversations':
      return <LeadsConversationsScreen />;
    case 'pipeline':
      return <LeadsPipelineScreen />;
    case 'funnel':
      return <LeadsFunnelScreen />;
    case 'meta-forms':
      return <LeadsMetaFormsScreen />;
    case 'automation':
      return <LeadsAutomationScreen />;
    case 'import':
      return <LeadsImportScreen />;
    case 'sources':
      return <LeadsSourcesScreen />;
    case 'tags':
      return <LeadsTagsScreen />;
    case 'settings':
      return <LeadsSettingsScreen />;
    case 'overview':
    default:
      return <LeadsOverviewScreen />;
  }
}
