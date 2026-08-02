/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  User,
  Download,
  Upload,
  RotateCcw,
  Sliders,
  Check,
  AlertTriangle,
  Bot,
  Key,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Trash2,
  Eraser,
  Mail,
} from 'lucide-react';
import { AISettings, LLMProvider, NotificationPreferences } from '../types';
import { prefs, changePassword, deleteAccount } from '../data/repository';
import ConfirmDialog from './ConfirmDialog';
import ModelSelector from './ModelSelector';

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

  const [localName, setLocalName] = useState(userName);
  const [localEmail, setLocalEmail] = useState(userEmail);
  const [importJson, setImportJson] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [showImportConfirm, setShowImportConfirm] = useState(false);

  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  const [showImportFeedback, setShowImportFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  // Preferências de UI in-app (localStorage). As notificações reais (email,
  // digest, streak, revisão semanal) migraram para a secção "Notificações por
  // Email" abaixo, persistidas em BD e consumidas pelo scheduler do backend.
  const [lembreteHidratacao, setLembreteHidratacao] = useState(() => prefs.getLembreteHidratacao());

  // Fuso horário e primeiro dia da semana — agora que existe envio agendado
  // (Fase 11.2), o scheduler precisa saber o fuso do utilizador.
  const [timezone, setTimezone] = useState(() => prefs.getTimezone());
  const [weekStartsOn, setWeekStartsOn] = useState(() => prefs.getWeekStartsOn());

  // Fase 11.2 — preferências reais de notificação por email (persistidas em
  // BD, o backend usa isto pra decidir quem recebe o digest diário).
  const [notifEmail, setNotifEmail] = useState(notificationPrefs.email);
  const [notifEmailEnabled, setNotifEmailEnabled] = useState(notificationPrefs.emailEnabled);
  const [notifDailyDigest, setNotifDailyDigest] = useState(notificationPrefs.dailyDigest);
  const [notifStreakRisk, setNotifStreakRisk] = useState(notificationPrefs.streakRiskAlert);
  const [notifWeeklyReminder, setNotifWeeklyReminder] = useState(notificationPrefs.weeklyReviewReminder);
  const [notifSaveFeedback, setNotifSaveFeedback] = useState(false);

  const handleSaveNotifPrefs = () => {
    onSaveNotificationPrefs({
      email: notifEmail.trim(),
      emailEnabled: notifEmailEnabled,
      dailyDigest: notifDailyDigest,
      streakRiskAlert: notifStreakRisk,
      weeklyReviewReminder: notifWeeklyReminder,
    });
    setNotifSaveFeedback(true);
    setTimeout(() => setNotifSaveFeedback(false), 2500);
  };

  // Trocar senha
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  // Excluir conta
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showLoadExampleConfirm, setShowLoadExampleConfirm] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [loadExampleFeedback, setLoadExampleFeedback] = useState(false);
  const [clearAllFeedback, setClearAllFeedback] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // AI Settings local state
  // IA-09: a chave local cai na `providerKeys` do provedor ativo, mesmo que a
  // `apiKey` legada esteja vazia — mantém as duas telas (esta e a de Conexões)
  // sincronizadas no mesmo modelo de dados multi-chave.
  const [localAiProvider, setLocalAiProvider] = useState<LLMProvider>(aiSettings.provider);
  const [localAiKey, setLocalAiKey] = useState(
    aiSettings.apiKey || aiSettings.providerKeys?.[aiSettings.provider] || ''
  );
  const [localAiModel, setLocalAiModel] = useState<string | undefined>(aiSettings.model);
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiSaveFeedback, setAiSaveFeedback] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setUserName(localName);
    setUserEmail(localEmail);

    setShowSaveFeedback(true);
    setTimeout(() => setShowSaveFeedback(false), 2500);
  };

  const handleExport = () => {
    const dataStr = onExportData();
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = `organizador_produtividade_backup_${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleExportCSVClick = () => {
    const csvStr = onExportCSV();
    const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvStr);

    const exportFileDefaultName = `organizador_produtividade_dados_${new Date().toISOString().split('T')[0]}.csv`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJson.trim()) return;

    const ok = onImportData(importJson);
    if (ok) {
      setShowImportFeedback({ success: true, msg: 'Dados carregados e sincronizados com sucesso!' });
      setImportJson('');
    } else {
      setShowImportFeedback({ success: false, msg: 'Erro: JSON inválido ou incompatível.' });
    }

    setTimeout(() => setShowImportFeedback(null), 4000);
  };

  const handleLoadExampleConfirmed = () => {
    setShowLoadExampleConfirm(false);
    onLoadExampleData();
    setLoadExampleFeedback(true);
    setTimeout(() => setLoadExampleFeedback(false), 2500);
  };

  const handleClearAllConfirmed = () => {
    setShowClearAllConfirm(false);
    onClearAllData();
    setClearAllFeedback(true);
    setTimeout(() => setClearAllFeedback(false), 2500);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({ success: false, msg: 'A senha precisa ter pelo menos 6 caracteres.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ success: false, msg: 'As senhas não coincidem.' });
      return;
    }

    setPasswordLoading(true);
    const result = await changePassword(newPassword);
    setPasswordLoading(false);

    if (result.success) {
      setPasswordFeedback({ success: true, msg: 'Senha atualizada com sucesso!' });
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordFeedback({ success: false, msg: result.error || 'Não foi possível atualizar a senha.' });
    }
    setTimeout(() => setPasswordFeedback(null), 4000);
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError(null);
    const result = await deleteAccount();
    setDeleteLoading(false);

    if (!result.success) {
      setDeleteError(result.error || 'Não foi possível excluir a conta.');
      return;
    }

    setShowDeleteConfirm(false);
    // Conta apagada no backend — encerra a sessão local, que já leva de
    // volta pra tela de login (o AuthView é o que renderiza sem sessão).
    await onLogout();
  };

  return (
    <div className="space-y-6">

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Coluna A: Perfil, Preferências, Senha */}
        <div className="space-y-6">

          {/* Profile Form */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <User className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                Perfil do Usuário
              </h3>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Email de Contato
                </label>
                <input
                  type="email"
                  required
                  value={localEmail}
                  onChange={(e) => setLocalEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                />
              </div>

              {/* Timezone & Week Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Fuso Horário
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => {
                      setTimezone(e.target.value);
                      prefs.setTimezone(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                  >
                    <option value="Africa/Luanda">Africa/Luanda (WAT)</option>
                    <option value="Africa/Maputo">Africa/Maputo (CAT)</option>
                    <option value="Europe/Lisbon">Europe/Lisbon (WET/WEST)</option>
                    <option value="America/Sao_Paulo">America/São Paulo (BRT)</option>
                    <option value="America/New_York">America/New York (EST/EDT)</option>
                    <option value="Europe/London">Europe/London (GMT/BST)</option>
                    <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                  </select>
                  <p className="text-[9px] text-zinc-400">Usado pelo envio agendado de emails.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Início da Semana
                  </label>
                  <select
                    value={weekStartsOn}
                    onChange={(e) => {
                      setWeekStartsOn(Number(e.target.value));
                      prefs.setWeekStartsOn(Number(e.target.value));
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                  >
                    <option value={1}>Segunda-feira (ISO)</option>
                    <option value={0}>Domingo</option>
                  </select>
                  <p className="text-[9px] text-zinc-400">Define a semana no Calendário e Revisão.</p>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
                <button
                  id="save-profile-btn"
                  type="submit"
                  className="px-4 py-2 text-white font-semibold rounded-lg text-xs transition-all flex items-center gap-1.5 btn-primary-shine"
                >
                  {showSaveFeedback ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      Perfil Atualizado!
                    </>
                  ) : (
                    'Salvar Perfil'
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Productivity Prefs — UI in-app only. Notificações reais (email, digest,
              streak, revisão semanal) estão na secção "Notificações por Email" abaixo. */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Sliders className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                Preferências de Produtividade
              </h3>
            </div>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-normal">
              Estas preferências afetam apenas o comportamento dentro da aplicação. Para notificações por email (resumo diário, alerta de sequência e lembrete de revisão semanal), usa a secção "Notificações por Email" abaixo.
            </p>

            <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-zinc-800 dark:text-zinc-200">Lembrete de Hidratação</p>
                  <p className="text-[10px] text-zinc-500">Sugerir ingestão hídrica a cada 2 horas na barra superior.</p>
                </div>
                <input
                  type="checkbox"
                  checked={lembreteHidratacao}
                  onChange={(e) => {
                    setLembreteHidratacao(e.target.checked);
                    prefs.setLembreteHidratacao(e.target.checked);
                  }}
                  className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0"
                />
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Lock className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                Trocar Senha
              </h3>
            </div>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Se entraste com Google, isto define uma senha extra pra login por email — não muda nada na tua conta Google.
            </p>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Nova Senha</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2 pr-9 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(v => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                  >
                    {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Confirmar Nova Senha</label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
                />
              </div>

              {passwordFeedback && (
                <div className={`p-2 rounded-lg text-xs ${passwordFeedback.success ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                  {passwordFeedback.msg}
                </div>
              )}

              <button
                type="submit"
                disabled={passwordLoading || !newPassword || !confirmPassword}
                className="w-full px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-semibold rounded-lg text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {passwordLoading ? 'Atualizando...' : 'Atualizar Senha'}
              </button>
            </form>
          </div>

        </div>

        {/* Coluna B: Backup, IA, Zona de Risco */}
        <div className="space-y-6">

          {/* Export/Import panel */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Download className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                Backup e Portabilidade de Dados
              </h3>
            </div>

            <p className="text-xs text-zinc-500 leading-normal">
              Seus dados ficam sincronizados no Supabase, mas recomendamos baixar um backup periódico — o JSON permite restauração completa, o CSV é útil para abrir em planilhas.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                id="btn-export-backup"
                onClick={handleExport}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 font-semibold"
              >
                <Download className="w-4 h-4" />
                Exportar Backup (JSON)
              </button>
              <button
                id="btn-export-csv"
                onClick={handleExportCSVClick}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 font-semibold"
              >
                <Download className="w-4 h-4" />
                Exportar CSV
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <label className="text-[10px] font-bold text-zinc-500 font-mono uppercase block">
                Restaurar / Importar Dados via JSON
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 font-semibold cursor-pointer">
                  {importFileName ? (
                    <><Check className="w-3.5 h-3.5 text-emerald-500" /> {importFileName}</>
                  ) : (
                    <><Upload className="w-4 h-4" /> Selecionar ficheiro JSON</>
                  )}
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setImportJson(reader.result as string);
                        setImportFileName(file.name);
                        setShowImportConfirm(true);
                      };
                      reader.readAsText(file);
                    }}
                  />
                </label>
                {importJson && (
                  <button
                    type="button"
                    onClick={() => { setImportJson(''); setImportFileName(''); }}
                    className="px-3 py-2 text-xs text-zinc-500 hover:text-red-500 border border-zinc-200 dark:border-zinc-800 rounded-lg font-semibold transition-colors"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {importJson && !showImportConfirm && (
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-2 max-h-24 overflow-y-auto font-mono whitespace-pre-wrap">
                  {importJson.length > 400 ? importJson.slice(0, 400) + '…' : importJson}
                </div>
              )}

              {showImportFeedback && (
                <div className={`p-2 rounded-lg text-xs ${showImportFeedback.success ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                  {showImportFeedback.msg}
                </div>
              )}
            </div>
          </div>

          {/* ============ SEÇÃO: IA ============ */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Inteligência Artificial</h2>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">Provedor de IA</label>
                <div className="space-y-2">
                  {[
                    { value: 'integrated', label: 'IA Integrada (Gratuita)', desc: 'Usa LLMs gratuitas gerenciadas pelo sistema. Zero configuração.' },
                    { value: 'groq', label: 'Groq (Llama 3)', desc: 'Ultra rápido. Free tier generoso. Requer sua chave Groq.' },
                    { value: 'openai', label: 'OpenAI (GPT-4o mini)', desc: 'Alta qualidade. Requer sua chave OpenAI.' },
                    { value: 'gemini', label: 'Google Gemini', desc: 'Alternativa poderosa. Requer sua chave Gemini.' },
                    { value: 'opencode', label: 'opencode.ai (Gratuito)', desc: 'LLMs gratuitos estáveis. Requer sua chave opencode.' },
                  ].map(opt => (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${localAiProvider === opt.value
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                        }`}
                    >
                      <input
                        type="radio"
                        name="ai-provider"
                        value={opt.value}
                        checked={localAiProvider === opt.value}
                        onChange={() => {
                          setLocalAiProvider(opt.value as LLMProvider);
                          setLocalAiModel(undefined);
                          // IA-09: carrega a chave já salva para o provedor escolhido
                          setLocalAiKey(aiSettings.providerKeys?.[opt.value] ?? '');
                        }}
                        className="mt-0.5 accent-indigo-600"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-white">{opt.label}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {localAiProvider !== 'integrated' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    <Key className="inline w-3 h-3 mr-1" />Sua Chave de API
                  </label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={localAiKey}
                      onChange={e => setLocalAiKey(e.target.value)}
                      placeholder={`Cole aqui sua chave do ${localAiProvider}...`}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(v => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
                    Sua chave fica salva localmente e é enviada apenas para o provedor escolhido.
                  </p>
                </div>
              )}

              {localAiProvider !== 'integrated' && (
                <div>
                  <ModelSelector
                    aiSettings={{ provider: localAiProvider, apiKey: localAiKey, model: localAiModel }}
                    onChange={s => setLocalAiModel(s.model)}
                  />
                </div>
              )}

              <button
                onClick={() => {
                  // IA-09: preserva providerKeys existentes e espelha a chave
                  // digitada no provedor ativo — a tela de Conexões lê daqui.
                  setAiSettings({
                    ...aiSettings,
                    provider: localAiProvider,
                    apiKey: localAiKey,
                    model: localAiModel,
                    providerKeys: {
                      ...aiSettings.providerKeys,
                      [localAiProvider]: localAiKey.trim(),
                    },
                  });
                  setAiSaveFeedback(true);
                  setTimeout(() => setAiSaveFeedback(false), 2000);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
              >
                {aiSaveFeedback ? <Check className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                {aiSaveFeedback ? 'Salvo!' : 'Salvar Configuração de IA'}
              </button>
            </div>
          </div>

          {/* Fase 11.2 — Notificações por Email */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Mail className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                Notificações por Email
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide mb-1 block">Email para envio</label>
                <input
                  type="email"
                  value={notifEmail}
                  onChange={(e) => setNotifEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Ativar envio por email</p>
                  <p className="text-[10px] text-zinc-500">Precisa de um email válido acima. Sem isto, nenhum email é enviado.</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifEmailEnabled}
                  onChange={(e) => setNotifEmailEnabled(e.target.checked)}
                  className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Resumo diário</p>
                  <p className="text-[10px] text-zinc-500">Tarefas de hoje, atrasadas e sequências de hábito em risco.</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifDailyDigest}
                  onChange={(e) => setNotifDailyDigest(e.target.checked)}
                  className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Alerta de sequência em risco</p>
                  <p className="text-[10px] text-zinc-500">Avisa quando um hábito diário com sequência ativa ainda não foi feito hoje.</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifStreakRisk}
                  onChange={(e) => setNotifStreakRisk(e.target.checked)}
                  className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Lembrete de revisão semanal</p>
                  <p className="text-[10px] text-zinc-500">Um empurrãozinho pra não esquecer a revisão da semana.</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifWeeklyReminder}
                  onChange={(e) => setNotifWeeklyReminder(e.target.checked)}
                  className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0"
                />
              </div>

              <button
                onClick={handleSaveNotifPrefs}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                {notifSaveFeedback ? <Check className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
                {notifSaveFeedback ? 'Salvo!' : 'Salvar Preferências de Notificação'}
              </button>
            </div>
          </div>

          {/* Zona de Risco */}
          <div className="bg-red-50/20 dark:bg-red-950/10 border border-red-100 dark:border-red-950/30 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h3 className="text-xs font-bold text-red-800 dark:text-red-400 uppercase tracking-wider font-sans">
                Zona de Risco
              </h3>
            </div>

            {/* F6: antes só existia um único botão de reset que sempre carregava
                os dados de exemplo — não havia como só limpar tudo e começar
                do zero. Agora as duas ações são distintas e explícitas. */}
            <div className="space-y-3">
              <p className="text-xs text-red-700/80 dark:text-red-300/80 leading-normal">
                Carregar dados de exemplo substitui tarefas, hábitos, planejamentos e metas pelo conteúdo de demonstração padrão. Limpar tudo apaga tudo e deixa o app vazio, sem repor exemplos.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  id="btn-load-example-data"
                  onClick={() => setShowLoadExampleConfirm(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-200 dark:border-red-900/60 hover:bg-red-100/50 text-red-700 dark:text-red-400 font-semibold rounded-lg text-xs transition-all"
                >
                  <RotateCcw className="w-4 h-4" />
                  {loadExampleFeedback ? 'Exemplo Carregado!' : 'Carregar Dados de Exemplo'}
                </button>
                <button
                  id="btn-clear-all-data"
                  onClick={() => setShowClearAllConfirm(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-200 dark:border-red-900/60 hover:bg-red-100/50 text-red-700 dark:text-red-400 font-semibold rounded-lg text-xs transition-all"
                >
                  <Eraser className="w-4 h-4" />
                  {clearAllFeedback ? 'Tudo Limpo!' : 'Limpar Tudo'}
                </button>
              </div>
            </div>

            <div className="h-px bg-red-100 dark:bg-red-950/40" />

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="inline-flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-xs hover:underline"
              >
                <LogOut className="w-4 h-4" />
                Sair da Conta
              </button>

              <button
                onClick={() => { setDeleteError(null); setShowDeleteConfirm(true); }}
                className="inline-flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-xs hover:underline"
              >
                <Trash2 className="w-4 h-4" />
                Excluir Conta Permanentemente
              </button>
            </div>
            {deleteError && (
              <p className="text-xs text-red-600 dark:text-red-400">{deleteError}</p>
            )}
          </div>

        </div>

      </div>

      <ConfirmDialog
        open={showLoadExampleConfirm}
        variant="danger"
        title="Carregar dados de exemplo?"
        message="Isso substitui todas as tuas tarefas, metas e hábitos criados pelo conteúdo de demonstração padrão. Não afeta login, nome ou email."
        confirmLabel="Carregar exemplo"
        onCancel={() => setShowLoadExampleConfirm(false)}
        onConfirm={handleLoadExampleConfirmed}
      />

      <ConfirmDialog
        open={showClearAllConfirm}
        variant="danger"
        title="Limpar todos os dados?"
        message="Isso apaga permanentemente todas as tuas tarefas, metas, hábitos, notas e planejamentos, deixando o app vazio — sem repor dados de exemplo. Não afeta login, nome ou email."
        confirmLabel="Limpar tudo"
        typeToConfirm="LIMPAR"
        onCancel={() => setShowClearAllConfirm(false)}
        onConfirm={handleClearAllConfirmed}
      />

      <ConfirmDialog
        open={showLogoutConfirm}
        variant="danger"
        title="Sair da conta?"
        message="Vais precisar de fazer login novamente pra continuar de onde parou."
        confirmLabel="Sair"
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => { setShowLogoutConfirm(false); onLogout(); }}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        variant="danger"
        title="Excluir conta permanentemente"
        message="Isso apaga a tua conta, todas as tarefas, metas, hábitos, notas e anexos, sem período de graça. Não tem como desfazer."
        confirmLabel={deleteLoading ? 'Excluindo...' : 'Excluir definitivamente'}
        typeToConfirm="EXCLUIR"
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
      />

      <ConfirmDialog
        open={showImportConfirm}
        variant="danger"
        title="Importar backup?"
        message={`Isto vai substituir todas as tuas tarefas, metas, hábitos, notas e planejamentos pelos dados do ficheiro "${importFileName}". Esta ação não pode ser desfeita.`}
        confirmLabel="Importar e Substituir"
        typeToConfirm="IMPORTAR"
        onCancel={() => { setShowImportConfirm(false); setImportJson(''); setImportFileName(''); }}
        onConfirm={() => {
          setShowImportConfirm(false);
          handleImportSubmit(new Event('submit') as any);
        }}
      />
    </div>
  );
}
