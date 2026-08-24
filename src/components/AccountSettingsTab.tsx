/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AISettings, NotificationPreferences } from '../types';
import ProfileSettingsPanel from './settings/ProfileSettingsPanel';
import ProductivityPrefsPanel from './settings/ProductivityPrefsPanel';
import PasswordSettingsPanel from './settings/PasswordSettingsPanel';
import BackupDataPanel from './settings/BackupDataPanel';
import AISettingsPanel from './settings/AISettingsPanel';
import EmailNotificationsPanel from './settings/EmailNotificationsPanel';
import DangerZonePanel from './settings/DangerZonePanel';

interface AccountSettingsTabProps {
  userName: string;
  setUserName: (name: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
  onClearAllData: () => void;
  onLoadExampleData: () => void;
  onImportData: (jsonData: string) => boolean;
  onExportData: () => string;
  onExportCSV: () => string;
  aiSettings: AISettings;
  setAiSettings: (s: AISettings) => void;
  notificationPrefs: NotificationPreferences;
  onSaveNotificationPrefs: (prefs: NotificationPreferences) => void;
  onLogout: () => void | Promise<void>;
}

export default function AccountSettingsTab({
  userName,
  setUserName,
  userEmail,
  setUserEmail,
  onClearAllData,
  onLoadExampleData,
  onImportData,
  onExportData,
  onExportCSV,
  aiSettings,
  setAiSettings,
  notificationPrefs,
  onSaveNotificationPrefs,
  onLogout,
}: AccountSettingsTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Coluna A: Perfil, Preferências, Senha */}
        <div className="space-y-6">
          <ProfileSettingsPanel
            userName={userName}
            setUserName={setUserName}
            userEmail={userEmail}
            setUserEmail={setUserEmail}
          />
          <ProductivityPrefsPanel />
          <PasswordSettingsPanel />
        </div>

        {/* Coluna B: Backup, IA, Notificações, Zona de Risco */}
        <div className="space-y-6">
          <BackupDataPanel
            onExportData={onExportData}
            onExportCSV={onExportCSV}
            onImportData={onImportData}
          />
          <AISettingsPanel
            aiSettings={aiSettings}
            setAiSettings={setAiSettings}
          />
          <EmailNotificationsPanel
            notificationPrefs={notificationPrefs}
            onSaveNotificationPrefs={onSaveNotificationPrefs}
          />
          <DangerZonePanel
            onClearAllData={onClearAllData}
            onLoadExampleData={onLoadExampleData}
            onLogout={onLogout}
          />
        </div>

      </div>
    </div>
  );
}
