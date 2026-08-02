/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { rateLimit } from 'express-rate-limit';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import { retrieveRelevantNotes, extractSources } from './src/data/noteSearch';

// Define o WebSocket globalmente para o Node.js v20 onde ele não é nativo
(globalThis as any).WebSocket = WebSocket;

dotenv.config();

// ---------------------------------------------------------------------------
// Cliente Supabase com service role — SÓ pra operações que o cliente (anon
// key) não pode fazer, como excluir a conta de um usuário. NUNCA expor essa
// chave pro frontend; ela só existe aqui no server.
// ---------------------------------------------------------------------------
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = supabaseUrl && supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  : null;

if (!supabaseAdmin) {
  console.warn('[server] SUPABASE_SERVICE_ROLE_KEY não configurada — /api/account/delete vai ficar indisponível.');
}

// ---------------------------------------------------------------------------
// Typed payload interfaces — replace all inline `any`
// ---------------------------------------------------------------------------

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatContext {
  // Data local (YYYY-MM-DD) do dispositivo do usuário no momento do envio.
  // Sem isto o modelo não tem como saber o que é "hoje", "atrasado" ou
  // "esta semana" — o prompt rápido "o que devo focar hoje?" fica sem base.
  todayStr?: string;
  activeTab?: string;
  // Fase 18: `id` é obrigatório aqui (não opcional) — as ações confirmáveis
  // (concluir/reagendar/ligar a meta) exigem que o modelo referencie um ID
  // real do workspace, nunca um inventado. Sem o campo no tipo, não dá pra
  // colocar o ID no snapshot que vai pro prompt.
  tasks?: Array<{ id: string; title: string; status?: string; priority?: string; category?: string; dueDate?: string }>;
  goals?: Array<{ id: string; title: string; progress?: number; targetDate?: string; category?: string }>;
  habits?: Array<{ title: string; streak?: number; category?: string }>;
  notes?: Array<{ title?: string; content?: string }>;
  plans?: Array<{ title: string; status?: string; duration?: string; category?: string }>;
  attachments?: Array<{ fileName: string }>;
  templates?: Array<{ title: string }>;
  planning?: Array<{ date?: string; mainFocus?: string; priorities?: Array<{ text: string }> }>;
  reviews?: Array<{ weekEndDate?: string; lessonsLearned?: string; focusNextWeek?: Array<{ text: string }> }>;
}

interface ChatRequestBody {
  messages: ChatMessage[];
  context?: ChatContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  /** IA-08 — instruções de skill compostas no system prompt real. */
  skillSystemPrompt?: string;
  /** IA-07 — agente ativo: persona + escopo de ações imposto no backend. */
  agent?: {
    id: string;
    name: string;
    systemPrompt?: string;
    allowedActions?: string[];
  };
}

interface TaskItem {
  title: string;
  status: string;
  priority: string;
  category: string;
}

interface GoalItem {
  title: string;
  category: string;
  progress: number;
  targetDate: string;
}

interface HabitItem {
  id: string;
  title: string;
  streak: number;
  category: string;
  history?: string[];
}

interface ReviewRequestBody {
  tasks?: TaskItem[];
  goals?: GoalItem[];
  habits?: HabitItem[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

interface RecentTaskSummary {
  title: string;
  category: string;
  priority: string;
}

interface SuggestTaskRequestBody {
  title: string;
  recentTasks?: RecentTaskSummary[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

interface DetectPatternsRequestBody {
  habits?: HabitItem[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

// Fase 19 — Hub de IA / onboarding guiado. Diferente dos outros três
// endpoints (que analisam dados existentes), este cria dado novo do zero —
// por isso pede menos do usuário (só área de foco e horizonte) e devolve uma
// meta + um pacote de tarefas prontos pra revisão, nunca aplicados sem
// confirmação explícita no frontend.
interface OnboardingPlanRequestBody {
  area: string;
  horizonte: string;
  todayStr?: string;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

// OpenAI-compatible response shape (Groq and OpenAI share the same schema)
interface OpenAICompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// Shape de cada evento SSE que Groq/OpenAI mandam quando stream: true.
// Difere da resposta não-streaming: em vez de `message.content` completo,
// vem `delta.content` com só o pedaço novo de texto (pode vir vazio em
// eventos de controle, ex.: o primeiro chunk que só define o `role`).
interface OpenAIStreamChunk {
  choices: Array<{
    delta: {
      content?: string;
    };
  }>;
}

// ---------------------------------------------------------------------------
// LLM Router: tries providers in cascade (Groq → Gemini → fallback error)
// ---------------------------------------------------------------------------

async function callLLM(
  prompt: string,
  systemPrompt: string,
  userApiKey?: string,
  userProvider?: string,
  userModel?: string
): Promise<{ text: string; provider: string }> {
  if (userApiKey && userProvider) {
    if (userProvider === 'groq') return { text: await callGroq(prompt, systemPrompt, userApiKey, userModel), provider: 'groq' };
    if (userProvider === 'openai') return { text: await callOpenAI(prompt, systemPrompt, userApiKey, userModel), provider: 'openai' };
    if (userProvider === 'gemini') return { text: await callGemini(prompt, systemPrompt, userApiKey, userModel), provider: 'gemini' };
    if (userProvider === 'opencode') return { text: await callopencode(prompt, systemPrompt, userApiKey, userModel), provider: 'opencode' };
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      return { text: await callGroq(prompt, systemPrompt, groqKey, userModel), provider: 'groq' };
    } catch (e) {
      console.warn('[LLM Router] Groq failed, falling back to Gemini:', e);
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      return { text: await callGemini(prompt, systemPrompt, geminiKey, userModel), provider: 'gemini' };
    } catch (e) {
      console.warn('[LLM Router] Gemini failed:', e);
    }
  }

  throw new Error('No LLM provider available. Please configure an API key in Settings.');
}

// ---------------------------------------------------------------------------
// LLM Router (streaming): mesma cascata do callLLM, mas empurra cada pedaço
// de texto pro `onChunk` assim que chega, em vez de esperar a resposta inteira.
//
// Limitação assumida conscientemente: o fallback entre provedores (Groq →
// Gemini) só é seguro ANTES do primeiro chunk ser emitido. Cada função
// callXStream valida `response.ok` e existência do corpo antes de começar a
// ler o stream, então uma falha de autenticação/rede na abertura da conexão
// ainda cai no catch e tenta o próximo provedor normalmente. Mas se a conexão
// abrir e cair no meio da transmissão, já mandamos texto pro usuário — nesse
// caso não dá pra "desfazer" o que já apareceu na tela trocando de provedor
// no meio, então o erro é propagado pra cima e a stream termina com um evento
// de erro. Essa é uma diferença de comportamento real em relação ao callLLM
// não-streaming (que sempre consegue tentar o próximo provedor até o fim).
async function callLLMStream(
  prompt: string,
  systemPrompt: string,
  onChunk: (chunk: string) => void,
  userApiKey?: string,
  userProvider?: string,
  userModel?: string
): Promise<{ fullText: string; provider: string }> {
  if (userApiKey && userProvider && userProvider !== 'integrated') {
    try {
      if (userProvider === 'groq') return { fullText: await callGroqStream(prompt, systemPrompt, userApiKey, onChunk, userModel), provider: 'groq' };
      if (userProvider === 'openai') return { fullText: await callOpenAIStream(prompt, systemPrompt, userApiKey, onChunk, userModel), provider: 'openai' };
      if (userProvider === 'gemini') return { fullText: await callGeminiStream(prompt, systemPrompt, userApiKey, onChunk, userModel), provider: 'gemini' };
      if (userProvider === 'opencode') return { fullText: await callopencodeStream(prompt, systemPrompt, userApiKey, onChunk, userModel), provider: 'opencode' };
    } catch (err) {
      console.warn(`[LLM Router] Provedor do utilizador (${userProvider}) falhou, a tentar provedor do sistema...`, err);
    }
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey && groqKey.trim()) {
    try {
      return { fullText: await callGroqStream(prompt, systemPrompt, groqKey, onChunk, userModel), provider: 'groq' };
    } catch (e) {
      console.warn('[LLM Router] Groq do sistema falhou, a tentar Gemini:', e);
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && geminiKey.trim()) {
    try {
      return { fullText: await callGeminiStream(prompt, systemPrompt, geminiKey, onChunk, userModel), provider: 'gemini' };
    } catch (e) {
      console.warn('[LLM Router] Gemini do sistema falhou:', e);
    }
  }

  throw new Error('Nenhum provedor de IA disponível ou sem conexão com a internet. Por favor, configure uma chave API válida em Conexões.');
}

// Lê um corpo de resposta SSE no formato OpenAI-compatible (usado por Groq e
// OpenAI) e vai chamando `onChunk` a cada pedaço de texto novo. Retorna o
// texto completo acumulado no final, pra quem chamou não precisar concatenar
// por fora. Compartilhado pelos dois provedores porque o formato é idêntico.
async function readOpenAICompatibleStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (chunk: string) => void
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // O corpo SSE vem em blocos "data: {...}\n\n", mas o TCP não respeita
      // essas fronteiras — um chunk de rede pode cortar uma linha ao meio.
      // Por isso guarda a última linha (possivelmente incompleta) de volta
      // no buffer e só processa as linhas fechadas.
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data) as OpenAIStreamChunk;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onChunk(delta);
          }
        } catch {
          // Linha SSE malformada ou fragmento que o split acima não pegou
          // inteiro — ignora e segue; não vale derrubar a stream toda por isso.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return fullText;
}

async function callGroqStream(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void,
  userModel?: string
): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    // Timeout maior que o das chamadas não-streaming: ali os 12s cobriam a
    // resposta inteira, aqui só precisam cobrir até o primeiro byte custar a
    // chegar — mas deixamos folga porque respostas longas de chat demoram
    // mais que os JSONs curtos dos outros três endpoints.
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: userModel || 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    }),
  });
  if (!response.ok) throw new Error(`Groq API error: ${response.status} ${await response.text()}`);
  if (!response.body) throw new Error('Groq API error: resposta sem corpo de stream.');
  return readOpenAICompatibleStream(response.body, onChunk);
}

async function callOpenAIStream(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void,
  userModel?: string
): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: userModel || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  if (!response.body) throw new Error('OpenAI API error: resposta sem corpo de stream.');
  return readOpenAICompatibleStream(response.body, onChunk);
}

async function callGeminiStream(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void,
  userModel?: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
  const stream = await ai.models.generateContentStream({
    model: userModel || 'gemini-1.5-flash',
    contents: prompt,
    config: { systemInstruction: systemPrompt },
  });

  let fullText = '';
  for await (const chunk of stream) {
    const piece = chunk.text || '';
    if (piece) {
      fullText += piece;
      onChunk(piece);
    }
  }
  return fullText;
}

async function callGroq(prompt: string, systemPrompt: string, apiKey: string, userModel?: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: userModel || 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });
  if (!response.ok) throw new Error(`Groq API error: ${response.status} ${await response.text()}`);
  const data = await response.json() as OpenAICompletionResponse;
  return data.choices[0].message.content;
}

async function callOpenAI(prompt: string, systemPrompt: string, apiKey: string, userModel?: string): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: userModel || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  const data = await response.json() as OpenAICompletionResponse;
  return data.choices[0].message.content;
}

async function callGemini(prompt: string, systemPrompt: string, apiKey: string, userModel?: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
  const response = await ai.models.generateContent({
    model: userModel || 'gemini-1.5-flash',
    contents: prompt,
    config: { systemInstruction: systemPrompt },
  });
  return response.text || '';
}

// 2.8 — Provider opencode: a API é OpenAI-compatible, então a chamada é
// idêntica à do Groq/OpenAI exceto pelo host e pelos dois headers extras
// (HTTP-Referer / X-Title) que a opencode pede pra elegibilidade nos modelos
// gratuitos. O corpo do stream reaproveita o mesmo readOpenAICompatibleStream.
async function callopencode(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  userModel?: string
): Promise<string> {
  const response = await fetch('https://opencode.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://nexo-produtividade.app',
      'X-Title': 'NEXO Produtividade',
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: userModel || 'meta-llama/llama-3.1-8b-instruct:free',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });
  if (!response.ok) throw new Error(`opencode API error: ${response.status} ${await response.text()}`);
  const data = await response.json() as OpenAICompletionResponse;
  return data.choices[0].message.content;
}

async function callopencodeStream(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void,
  userModel?: string
): Promise<string> {
  const response = await fetch('https://opencode.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://nexo-produtividade.app',
      'X-Title': 'NEXO Produtividade',
    },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: userModel || 'meta-llama/llama-3.1-8b-instruct:free',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    }),
  });
  if (!response.ok) throw new Error(`opencode API error: ${response.status} ${await response.text()}`);
  if (!response.body) throw new Error('opencode API error: resposta sem corpo de stream.');
  return readOpenAICompatibleStream(response.body, onChunk);
}

// ---------------------------------------------------------------------------
// Fase 5.4 — Snapshot real do workspace para a IA contextual
// Antes disto, o endpoint só enviava contagens ("3 tarefas"), então o modelo
// não tinha nenhuma informação real para priorizar ou responder com precisão.
// ---------------------------------------------------------------------------

const WEEKDAYS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function weekdayPt(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return WEEKDAYS_PT[new Date(y, (m || 1) - 1, d || 1).getDay()];
}

// Diferença em dias entre duas datas YYYY-MM-DD, calculada em UTC pra não
// sofrer deslocamento de fuso horário (só a contagem de dias importa aqui).
function daysBetween(fromStr: string, toStr: string): number {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86400000);
}

// Traduz uma dueDate crua num estado que o modelo consegue raciocinar sobre,
// em vez de uma string de data isolada sem significado ("2026-07-25").
function describeDueDate(dueDate: string | undefined, todayStr: string): string {
  if (!dueDate) return 'sem prazo';
  if (dueDate === todayStr) return 'vence hoje';
  const diff = daysBetween(dueDate, todayStr); // > 0 se dueDate é no passado
  if (diff > 0) return `ATRASADA há ${diff} dia${diff === 1 ? '' : 's'}`;
  const diasRestantes = -diff;
  return `vence em ${diasRestantes} dia${diasRestantes === 1 ? '' : 's'}`;
}

function buildWorkspaceSnapshot(context: ChatContext, query?: string): string {
  const parts: string[] = [];

  // Fallback defensivo: se o cliente ainda não enviar todayStr (ex.: cache de
  // frontend antigo), usa a data do próprio servidor — menos preciso perto da
  // meia-noite por causa do fuso, mas nunca deixa o campo "hoje" vazio.
  const now = new Date();
  const todayStr = context.todayStr
    || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  parts.push(`HOJE: ${todayStr} (${weekdayPt(todayStr)})${context.activeTab ? ` | TELA ATIVA: ${context.activeTab}` : ''}`);

  const pendingTasks = (context.tasks || [])
    .filter(t => t.status !== 'completed')
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'))
    .slice(0, 15);

  if (pendingTasks.length > 0) {
    parts.push(
      'TAREFAS PENDENTES (ordenadas por prazo):\n' +
      pendingTasks
        .map(t => `- [id: ${t.id}] "${t.title}" [prioridade: ${t.priority || 'n/d'}, categoria: ${t.category || 'n/d'}, prazo: ${describeDueDate(t.dueDate, todayStr)}]`)
        .join('\n')
    );
  }

  const activeGoals = (context.goals || []).filter(g => (g.progress ?? 0) < 100).slice(0, 10);
  if (activeGoals.length > 0) {
    parts.push(
      'METAS ATIVAS:\n' +
      activeGoals
        .map(g => `- [id: ${g.id}] "${g.title}" [progresso: ${g.progress ?? 0}%, prazo: ${g.targetDate || 'sem prazo'}, categoria: ${g.category || 'n/d'}]`)
        .join('\n')
    );
  }

  const habitsList = (context.habits || []).slice(0, 10);
  if (habitsList.length > 0) {
    parts.push(
      'HÁBITOS E SEQUÊNCIAS ATIVAS (STREAKS):\n' +
      habitsList
        .map(h => `- "${h.title}" [sequência atual: ${h.streak ?? 0} dias, categoria: ${h.category || 'n/d'}]`)
        .join('\n')
    );
  }

  // Fase 6.4 — Q&A sobre notas: além da lista de títulos, recupera as notas
  // mais relevantes para a pergunta do utilizador e injeta o CONTEÚDO delas,
  // com uma etiqueta de fonte que o modelo usa para citar ([[FONTE ...]]).
  const notesList = (context.notes || []).slice(0, 8);
  if (notesList.length > 0) {
    parts.push(
      'NOTAS RECENTES (títulos):\n' +
      notesList.map(n => `- "${n.title || '(sem título)'}"`).join('\n')
    );
  }

  if (query && (context.notes || []).length > 0) {
    const relevantNotes = retrieveRelevantNotes(context.notes || [], query, 4);
    if (relevantNotes.length > 0) {
      parts.push(
        'NOTAS RELEVANTES PARA A PERGUNTA (conteúdo — use-as para responder perguntas sobre as notas; cada uma tem uma etiqueta de fonte que você deve citar):\n' +
        relevantNotes
          .map(n => `- [FONTE: "${n.title || '(sem título)'}"]\n  Conteúdo: ${(n.content || '').trim().slice(0, 1500)}`)
          .join('\n')
      );
    }
  }

  const activePlans = (context.plans || []).filter(p => p.status !== 'archived').slice(0, 8);
  if (activePlans.length > 0) {
    parts.push(
      'PLANOS ATIVOS:\n' +
      activePlans
        .map(p => `- "${p.title}" [status: ${p.status || 'n/d'}, prazo: ${p.duration || 'n/d'}, categoria: ${p.category || 'n/d'}]`)
        .join('\n')
    );
  }

  const attachmentsList = (context.attachments || []).slice(0, 8);
  if (attachmentsList.length > 0) {
    parts.push(
      'ANEXOS RECENTES (nomes de ficheiro):\n' +
      attachmentsList.map(a => `- "${a.fileName}"`).join('\n')
    );
  }

  const templatesList = (context.templates || []).slice(0, 8);
  if (templatesList.length > 0) {
    parts.push(
      'MODELOS DE TAREFA DISPONÍVEIS:\n' +
      templatesList.map(t => `- "${t.title}"`).join('\n')
    );
  }

  if (context.planning && context.planning.length > 0) {
    const todayPlan = context.planning.find(p => p.date === todayStr) || context.planning[0];
    if (todayPlan) {
      const prioritiesStr = (todayPlan.priorities || []).map(pr => `  * ${pr.text}`).join('\n');
      parts.push(
        `PLANEJAMENTO DIÁRIO (${todayPlan.date === todayStr ? 'hoje' : todayPlan.date || 'recente'}):\n` +
        `Foco Principal: "${todayPlan.mainFocus || '(sem foco definido)'}"` +
        (prioritiesStr ? `\nPrioridades:\n${prioritiesStr}` : '')
      );
    }
  }

  if (context.reviews && context.reviews.length > 0) {
    const latestReview = context.reviews[0];
    if (latestReview) {
      parts.push(
        `ÚLTIMA REVISÃO SEMANAL:\n` +
        `Aprendizados: "${latestReview.lessonsLearned || '(sem aprendizados registrados)'}"`
      );
    }
  }

  return parts.length > 0
    ? `\n\nCONTEXTO ATUAL DO WORKSPACE DO USUÁRIO:\n${parts.join('\n\n')}`
    : '';
}

// Fase 6.2 — observabilidade básica (em memória, por processo). Sem tabela de
// banco: é telemetria agregada pra tomar decisão de modelo/limites, não dado
// de auditoria por utilizador — o `activity_log` (client) já cobre isso.
// Limitação assumida: reiniciar o servidor zera os contadores. Feedback de
// resposta (👍/👎) fica retido com o mesmo ciclo de vida.
const MAX_TELEMETRY = 300;
const telemetry: Array<{ provider: string; latencyMs: number; ok: boolean; ts: number }> = [];
const feedback: Array<{ provider: string; rating: 'up' | 'down'; ts: number }> = [];

function recordTelemetry(provider: string, latencyMs: number, ok: boolean): void {
  telemetry.push({ provider: provider || 'unknown', latencyMs, ok, ts: Date.now() });
  if (telemetry.length > MAX_TELEMETRY) telemetry.shift();
}

// ---------------------------------------------------------------------------
// Express setup
// ---------------------------------------------------------------------------

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '2mb' }));

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a few minutes before trying again.' },
});

app.use('/api/gemini/', aiLimiter);
app.use('/api/ai/', aiLimiter);

// Bem mais restritivo que o limiter de IA — é uma ação destrutiva e irreversível.
const accountDeleteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarda um pouco antes de tentar de novo.' },
});

// ---------------------------------------------------------------------------
// Endpoint: Excluir conta permanentemente
// ---------------------------------------------------------------------------
// O cliente (chave anon) não tem permissão pra se autoexcluir — isso exige
// a service role key, que só pode rodar aqui no backend. O usuário se
// autentica passando o próprio access_token da sessão Supabase; o backend
// valida esse token e só apaga a conta dona dele, nunca uma conta arbitrária.
app.post('/api/account/delete', accountDeleteLimiter, async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Exclusão de conta não configurada no servidor.' });
  }

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

    if (!token) {
      return res.status(401).json({ error: 'Token de autenticação ausente.' });
    }

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Faz login de novo e tenta outra vez.' });
    }

    const userId = userData.user.id;

    // Remove os arquivos do usuário no bucket de anexos. As linhas nas
    // tabelas (activity_log, automation_rules, attachments, tasks, etc.)
    // são apagadas via "on delete cascade" quando o usuário é excluído
    // logo abaixo — mas os arquivos no Storage não fazem parte dessa
    // cascade e ficariam órfãos se não forem removidos manualmente aqui.
    const { data: files, error: listError } = await supabaseAdmin.storage
      .from('attachments')
      .list(userId);

    if (listError) {
      console.warn('[account/delete] Falha ao listar anexos do usuário:', listError);
    } else if (files && files.length > 0) {
      const paths = files.map(f => `${userId}/${f.name}`);
      const { error: removeError } = await supabaseAdmin.storage.from('attachments').remove(paths);
      if (removeError) {
        console.warn('[account/delete] Falha ao remover anexos do usuário:', removeError);
      }
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error('[account/delete] Falha ao excluir usuário:', deleteError);
      return res.status(500).json({ error: 'Não foi possível excluir a conta. Tenta novamente em instantes.' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('[account/delete] Erro inesperado:', error);
    res.status(500).json({ error: 'Erro inesperado ao excluir conta.' });
  }
});

// ---------------------------------------------------------------------------
// Fase 8 — Integração Google Calendar (tarefa → evento)
// ---------------------------------------------------------------------------
// O Supabase entrega um provider_token/provider_refresh_token do Google só
// no instante do login, e não os renova sozinho. Guardamos o refresh_token
// numa tabela própria (google_tokens, só service_role) e, a cada sincronização,
// trocamos esse refresh_token por um access_token novo direto na Google.

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
  console.warn('[server] GOOGLE_CLIENT_ID/SECRET não configurados — sincronização com Google Calendar vai ficar indisponível.');
}

const calendarLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas sincronizações com o Calendar. Aguarda um pouco.' },
});

// Express 4 não reencaminha rejeições de handlers async para o middleware de
// erro — um fetch/Supabase a falhar no meio de uma rota deixaria o pedido
// preso. Este wrapper desvia qualquer rejeição para next(err), que chega ao
// middleware global de erro (JSON 5xx) em vez de travar a rota.
const asyncRoute = (fn: (req: express.Request, res: express.Response, next: express.NextFunction) => Promise<unknown>) =>
  (req: express.Request, res: express.Response, next: express.NextFunction) => {
    fn(req, res, next).catch(next);
  };


// Valida o access_token da sessão Supabase vindo no header Authorization e
// devolve o userId dono da sessão. Mesmo padrão do endpoint de exclusão de
// conta — nunca confia num userId vindo do corpo da requisição.
async function getAuthenticatedUserId(req: express.Request): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
  if (!token) return null;

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user.id;
  } catch (e) {
    // Supabase inalcançável (timeout de rede/DNS/firewall): em vez de deixar a
    // rejeição subir como unhandled rejection num handler async do Express 4
    // (que interrompe o processo e espalha stack traces), devolve null — a
    // rota responde 401 sem quebrar o servidor.
    console.warn('[auth] Falha ao validar sessão (Supabase inalcançável?):', e);
    return null;
  }
}

async function getGoogleAccessToken(userId: string): Promise<string | null> {
  if (!supabaseAdmin || !googleClientId || !googleClientSecret) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('google_tokens')
      .select('refresh_token')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data?.refresh_token) return null;

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: googleClientId,
        client_secret: googleClientSecret,
        refresh_token: data.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      console.warn('[calendar] Falha ao renovar access_token do Google:', await response.text());
      return null;
    }

    const json = (await response.json()) as { access_token?: string };
    return json.access_token || null;
  } catch (e) {
    // Rede sem acesso (Supabase/Google): falha silenciosa e segura — a task
    // continua a existir no Organiza, só não sincroniza; nunca um crash.
    console.warn('[calendar] Falha ao obter access_token do Google (rede?):', e);
    return null;
  }
}

// Guarda (ou atualiza) o refresh_token do Google logo após um login novo.
// Chamado pelo frontend uma vez, assim que o SIGNED_IN dispara e a sessão
// traz um provider_refresh_token.
app.post('/api/auth/google-token', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken ausente.' });
  }

  const { error } = await supabaseAdmin
    .from('google_tokens')
    .upsert({ user_id: userId, refresh_token: refreshToken, updated_at: new Date().toISOString() });

  if (error) {
    console.error('[auth/google-token] Falha ao guardar refresh_token:', error);
    return res.status(500).json({ error: 'Não foi possível guardar a credencial do Google.' });
  }

  res.json({ success: true });
}));

// Cria ou atualiza o evento correspondente a uma task. O vínculo (qual
// googleEventId pertence a qual task) é lido e gravado aqui mesmo, na
// tabela task_calendar_links — não confia em nada que o frontend mande
// sobre isso, porque foi exatamente esse dado vivendo em memória/local que
// causou eventos duplicados (ver comentário da migration fase_8_2).
// Devolve o googleEventId só de referência; o frontend não precisa guardá-lo.
app.post('/api/calendar/sync-task', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { taskId, title, description, dueDate } = req.body as {
    taskId?: string;
    title?: string;
    description?: string;
    dueDate?: string;
  };

  if (!taskId || !title || !dueDate) {
    return res.status(400).json({ error: 'taskId, title e dueDate são obrigatórios.' });
  }

  const accessToken = await getGoogleAccessToken(userId);
  if (!accessToken) {
    // Usuário ainda não concedeu o escopo do Calendar, ou o refresh_token
    // expirou/foi revogado — falha silenciosa do ponto de vista da task,
    // ela continua existindo normalmente no Organiza, só não sincroniza.
    return res.status(409).json({ error: 'Sem acesso ao Google Calendar. Faz login novamente com Google.' });
  }

  const { data: existingLink } = await supabaseAdmin
    .from('task_calendar_links')
    .select('google_event_id')
    .eq('user_id', userId)
    .eq('task_id', taskId)
    .maybeSingle();

  const existingEventId = existingLink?.google_event_id;

  // Evento de dia inteiro na data de vencimento — dueDate é uma data (sem
  // horário) no modelo de dados atual do Organiza.
  const eventBody = {
    summary: title,
    description: description || undefined,
    start: { date: dueDate },
    end: { date: dueDate },
  };

  let isUpdate = Boolean(existingEventId);
  let url = isUpdate
    ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${existingEventId}`
    : 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

  let response = await fetch(url, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventBody),
  });

  // 404 num PATCH significa que o evento foi apagado manualmente no Google —
  // o vínculo antigo ficou órfão, apaga e tenta de novo como criação.
  if (!response.ok && isUpdate && response.status === 404) {
    await supabaseAdmin.from('task_calendar_links').delete().eq('user_id', userId).eq('task_id', taskId);
    isUpdate = false;
    url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(eventBody),
    });
  }

  if (!response.ok) {
    const errText = await response.text();
    console.warn('[calendar/sync-task] Falha na Calendar API:', errText);
    return res.status(502).json({ error: 'Falha ao sincronizar com o Google Calendar.' });
  }

  const json = (await response.json()) as { id: string };

  const { error: upsertError } = await supabaseAdmin.from('task_calendar_links').upsert({
    user_id: userId,
    task_id: taskId,
    google_event_id: json.id,
    synced_due_date: dueDate,
    updated_at: new Date().toISOString(),
  });

  if (upsertError) {
    console.error('[calendar/sync-task] Evento criado mas vínculo não foi salvo:', upsertError);
    return res.status(502).json({ error: 'Evento sincronizado, mas não foi possível salvar o vínculo.' });
  }

  res.json({ googleEventId: json.id });
}));

// Apaga o evento correspondente quando a task é excluída no Organiza. Só
// recebe o taskId — consulta o próprio vínculo persistido pra saber se há
// algo a apagar, então é seguro chamar mesmo sem saber se essa task chegou
// a sincronizar alguma vez.
app.post('/api/calendar/delete-task', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { taskId } = req.body as { taskId?: string };
  if (!taskId) {
    return res.status(400).json({ error: 'taskId ausente.' });
  }

  const { data: link } = await supabaseAdmin
    .from('task_calendar_links')
    .select('google_event_id')
    .eq('user_id', userId)
    .eq('task_id', taskId)
    .maybeSingle();

  if (!link?.google_event_id) {
    // Task nunca chegou a sincronizar — nada a apagar no Google.
    return res.json({ success: true });
  }

  const accessToken = await getGoogleAccessToken(userId);
  if (!accessToken) {
    // Sem acesso ao Google — não há o que fazer aqui, mas isso não deve
    // bloquear a exclusão da task no Organiza (o chamador ignora esse erro).
    return res.status(409).json({ error: 'Sem acesso ao Google Calendar.' });
  }

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${link.google_event_id}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } }
  );

  // 404/410 = evento já não existe (foi apagado manualmente no Google antes) — tudo bem, é o estado desejado.
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    const errText = await response.text();
    console.warn('[calendar/delete-task] Falha ao apagar evento:', errText);
    return res.status(502).json({ error: 'Falha ao apagar evento no Google Calendar.' });
  }

  await supabaseAdmin.from('task_calendar_links').delete().eq('user_id', userId).eq('task_id', taskId);

  res.json({ success: true });
}));

// E14/S11 — estado real de sincronização por task, pro badge do Calendar
// parar de mentir "sincronizado" sempre. Devolve só os vínculos que existem;
// o frontend cruza com o dueDate de cada task pra decidir synced/pending.
app.get('/api/calendar/import-events', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Serviço não disponível (service role não configurada).' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Utilizador não autenticado.' });
  }

  const daysStr = req.query.days as string | undefined;
  const days = Math.min(90, Math.max(1, parseInt(daysStr || '14', 10) || 14));

  try {
    const accessToken = await getGoogleAccessToken(userId);
    if (!accessToken) return res.json({ events: [] });

    const timeMin = new Date();
    timeMin.setHours(0, 0, 0, 0);
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + days);
    timeMax.setHours(23, 59, 59, 999);

    const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
      + `?timeMin=${timeMin.toISOString()}&timeMax=${timeMax.toISOString()}`
      + '&maxResults=500&singleEvents=true&orderBy=startTime';

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('[calendar/import-events] Falha na Calendar API:', errText);
      return res.json({ events: [] });
    }

    const json = await response.json();
    const events = (json.items || []).map((ev: any) => ({
      id: ev.id,
      title: ev.summary || '(sem título)',
      startDate: ev.start?.date || ev.start?.dateTime?.slice(0, 10) || null,
      endDate: ev.end?.date || ev.end?.dateTime?.slice(0, 10) || null,
      startDateTime: ev.start?.dateTime || null,
      endDateTime: ev.end?.dateTime || null,
      isAllDay: !ev.start?.dateTime,
    }));

    res.json({ events });
  } catch (e) {
    console.warn('[calendar/import-events] Erro ao importar eventos do Google:', e);
    res.json({ events: [] });
  }
}));

app.get('/api/calendar/status', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const taskIdsParam = (req.query.taskIds as string | undefined) || '';
  const taskIds = taskIdsParam.split(',').map(id => id.trim()).filter(Boolean);
  if (taskIds.length === 0) {
    return res.json({ links: [] });
  }

  const { data, error } = await supabaseAdmin
    .from('task_calendar_links')
    .select('task_id, synced_due_date')
    .eq('user_id', userId)
    .in('task_id', taskIds);

  if (error) {
    console.error('[calendar/status] Falha ao consultar vínculos:', error);
    return res.status(500).json({ error: 'Falha ao consultar estado de sincronização.' });
  }

  res.json({ links: data ?? [] });
}));

// ---------------------------------------------------------------------------
// Fase 5.1 — Endpoint de sumarização de conversa
// ---------------------------------------------------------------------------

interface SummarizeRequestBody {
  messages: ChatMessage[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

app.post('/api/ai/summarize', async (req, res) => {
  try {
    const { messages, userApiKey, userProvider, userModel } = req.body as SummarizeRequestBody;
    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: 'Messages are required.' });
    }

    const prompt = messages
      .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
      .join('\n');

    const systemPrompt = 'Resuma a conversa abaixo em 2-3 frases concisas em português, capturando decisões tomadas, tarefas criadas, metas discutidas e o contexto principal. Seja objetivo.';

    const result = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    res.json({ summary: result.text });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error in summarization:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Endpoint: Generic AI Chat (provider-agnostic)
// ---------------------------------------------------------------------------

// C2: extrai a marcação [[SUGERIR_TAREFA ...]] (se presente) do fim da resposta
// da IA, valida os campos contra os enums reais do app e devolve o texto já
// limpo pro usuário + a sugestão estruturada (ou null se a IA não sugeriu nada).
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_CATEGORIES = new Set(['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos']);

function extractSuggestedTask(rawReply: string): {
  reply: string;
  suggestedTask: { title: string; priority: string; category: string; dueDate?: string; goalId?: string } | null;
} {
  const markerRegex = /\[\[SUGERIR_TAREFA\s+titulo="([^"]*)"\s+prioridade="([^"]*)"\s+categoria="([^"]*)"(?:\s+dataLimite="([^"]*)")?(?:\s+metaId="([^"]*)")?\]\]\s*$/;
  const match = rawReply.match(markerRegex);

  if (!match) {
    return { reply: rawReply.trim(), suggestedTask: null };
  }

  const [, titulo, prioridade, categoria, dataLimite, metaId] = match;
  const cleanedReply = rawReply.replace(markerRegex, '').trim();

  if (!titulo.trim()) {
    return { reply: cleanedReply, suggestedTask: null };
  }

  const result: { title: string; priority: string; category: string; dueDate?: string; goalId?: string } = {
    title: titulo.trim(),
    priority: VALID_PRIORITIES.has(prioridade) ? prioridade : 'medium',
    category: VALID_CATEGORIES.has(categoria) ? categoria : 'Pessoal',
  };
  if (dataLimite && /^\d{4}-\d{2}-\d{2}$/.test(dataLimite)) {
    result.dueDate = dataLimite;
  }
  if (metaId && metaId.trim()) {
    result.goalId = metaId.trim();
  }

  return { reply: cleanedReply, suggestedTask: result };
}

// Fase 3 — Copiloto de Ações Compostas: extrai [[CRIAR_REVISÃO ...]] do fim
// da resposta da IA. Essa marcação só é emitida quando o usuário pede
// explicitamente para a IA rascunhar a revisão semanal completa com base nos dados.
function extractCompositeReview(text: string): {
  cleanText: string;
  compositeAction: {
    type: 'save_weekly_review';
    weekStartDate: string;
    weekEndDate: string;
    lessonsLearned: string;
    wellbeingScore: number;
    focusNextWeek: { text: string }[];
  } | null;
} {
  const markerRegex = /\[\[CRIAR_REVISÃO\s+inicio="([^"]*)"\s+fim="([^"]*)"\s+pontuacao=(\d+)\s+aprendizados="([^"]*)"\s+focos="([^"]*)"\]\]\s*$/s;
  const match = text.match(markerRegex);
  if (!match) return { cleanText: text.trim(), compositeAction: null };

  const [, inicio, fim, pontuacaoStr, aprendizados, focosStr] = match;
  const cleanText = text.replace(markerRegex, '').trim();
  const pontuacao = Math.min(5, Math.max(1, parseInt(pontuacaoStr, 10) || 3));
  const focos = focosStr
    .split('|')
    .map(f => f.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map(text => ({ text }));

  return {
    cleanText,
    compositeAction: {
      type: 'save_weekly_review',
      weekStartDate: inicio,
      weekEndDate: fim,
      lessonsLearned: aprendizados,
      wellbeingScore: pontuacao,
      focusNextWeek: focos,
    },
  };
}

// ---------------------------------------------------------------------------
// Fase 18 — Ações confirmáveis da IA (fase 1 do roadmap de médio prazo):
// concluir tarefa, reagendar tarefa, ligar tarefa a uma meta. Ao contrário do
// [[SUGERIR_TAREFA ...]] (que cria algo novo), estas três mutam uma entidade
// EXISTENTE — por isso a marcação carrega um `id` que só pode ter vindo do
// snapshot do workspace (buildWorkspaceSnapshot lista `[id: ...]` em cada
// tarefa/meta). Não há validação aqui de que o id realmente existe: essa
// checagem fica pro frontend, no momento em que o usuário confirma a ação e
// o handler procura a tarefa pelo id recebido — se não achar, simplesmente
// não faz nada. Isso é intencional: o backend não tem acesso aos dados reais
// do usuário (só ao que foi enviado no snapshot), então "validar" aqui seria
// só confiar de novo no que o próprio modelo devolveu.
type ConfirmableActionResult =
  | { type: 'complete_task'; taskId: string; taskTitle: string }
  | { type: 'reschedule_task'; taskId: string; taskTitle: string; newDueDate: string }
  | { type: 'link_task_goal'; taskId: string; taskTitle: string; goalId: string; goalTitle: string }
  // Fase 4.1 — Ações em lote
  | { type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }
  | { type: 'complete_batch'; taskIds: string[]; taskTitles: string[] };

function extractConfirmableAction(text: string): {
  cleanText: string;
  confirmableAction: ConfirmableActionResult | null;
} {
  // Fase 4.1 — Ações em lote (verificadas primeiro para não confundir com ações singulares)
  const rescheduleBatchRegex = /\[\[REAGENDAR_LOTE\s+ids="([^"]*)"\s+titulos="([^"]*)"\s+novaData="([^"]*)"\]\]\s*$/;
  const rescheduleBatchMatch = text.match(rescheduleBatchRegex);
  if (rescheduleBatchMatch) {
    const [, idsStr, titulosStr, novaData] = rescheduleBatchMatch;
    const ids = idsStr.split(',').map(s => s.trim()).filter(Boolean);
    const titulos = titulosStr.split('|').map(s => s.trim()).filter(Boolean);
    if (ids.length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(novaData)) {
      return { cleanText: text.replace(rescheduleBatchRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(rescheduleBatchRegex, '').trim(),
      confirmableAction: { type: 'reschedule_batch', taskIds: ids, taskTitles: titulos, newDueDate: novaData },
    };
  }

  const completeBatchRegex = /\[\[CONCLUIR_LOTE\s+ids="([^"]*)"\s+titulos="([^"]*)"\]\]\s*$/;
  const completeBatchMatch = text.match(completeBatchRegex);
  if (completeBatchMatch) {
    const [, idsStr, titulosStr] = completeBatchMatch;
    const ids = idsStr.split(',').map(s => s.trim()).filter(Boolean);
    const titulos = titulosStr.split('|').map(s => s.trim()).filter(Boolean);
    if (ids.length === 0) {
      return { cleanText: text.replace(completeBatchRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(completeBatchRegex, '').trim(),
      confirmableAction: { type: 'complete_batch', taskIds: ids, taskTitles: titulos },
    };
  }

  const completeRegex = /\[\[CONCLUIR_TAREFA\s+id="([^"]*)"\s+titulo="([^"]*)"\]\]\s*$/;
  const completeMatch = text.match(completeRegex);
  if (completeMatch) {
    const [, id, titulo] = completeMatch;
    if (!id.trim() || !titulo.trim()) return { cleanText: text.replace(completeRegex, '').trim(), confirmableAction: null };
    return {
      cleanText: text.replace(completeRegex, '').trim(),
      confirmableAction: { type: 'complete_task', taskId: id, taskTitle: titulo },
    };
  }

  const rescheduleRegex = /\[\[REAGENDAR_TAREFA\s+id="([^"]*)"\s+titulo="([^"]*)"\s+novaData="([^"]*)"\]\]\s*$/;
  const rescheduleMatch = text.match(rescheduleRegex);
  if (rescheduleMatch) {
    const [, id, titulo, novaData] = rescheduleMatch;
    if (!id.trim() || !titulo.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(novaData)) {
      return { cleanText: text.replace(rescheduleRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(rescheduleRegex, '').trim(),
      confirmableAction: { type: 'reschedule_task', taskId: id, taskTitle: titulo, newDueDate: novaData },
    };
  }

  const linkGoalRegex = /\[\[LIGAR_META\s+id="([^"]*)"\s+titulo="([^"]*)"\s+metaId="([^"]*)"\s+metaTitulo="([^"]*)"\]\]\s*$/;
  const linkGoalMatch = text.match(linkGoalRegex);
  if (linkGoalMatch) {
    const [, id, titulo, metaId, metaTitulo] = linkGoalMatch;
    if (!id.trim() || !titulo.trim() || !metaId.trim() || !metaTitulo.trim()) {
      return { cleanText: text.replace(linkGoalRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(linkGoalRegex, '').trim(),
      confirmableAction: { type: 'link_task_goal', taskId: id, taskTitle: titulo, goalId: metaId, goalTitle: metaTitulo },
    };
  }

  return { cleanText: text.trim(), confirmableAction: null };
}

// Fase 6.1 — Automação proposta pela IA. A resposta termina com o marcador
// [[PROPOR_AUTOMACAO ...]] quando o usuário descreve um padrão repetitivo que
// poderia virar regra automática. Segue o mesmo molde dos outros extractors:
// valida os enums reais do app e devolve o objeto estruturado (ou null).
const VALID_TRIGGER_TYPES = new Set(['overdue', 'stale_in_progress']);
const VALID_AUTOMATION_ACTIONS = new Set(['raise_priority', 'set_status']);
const VALID_TASK_STATUSES = new Set(['todo', 'in_progress', 'completed', 'postponed']);

function extractProposedAutomation(text: string): {
  cleanText: string;
  proposedAutomation: { name: string; triggerType: string; triggerDays: number; actionType: string; actionValue?: string } | null;
} {
  const markerRegex = /\[\[PROPOR_AUTOMACAO\s+nome="([^"]*)"\s+gatilho="([^"]*)"\s+diasGatilho=(\d+)\s+acao="([^"]*)"(?:\s+valorAcao="([^"]*)")?\]\]\s*$/;
  const match = text.match(markerRegex);
  if (!match) return { cleanText: text.trim(), proposedAutomation: null };

  const [, nome, gatilho, diasGatilhoStr, acao, valorAcao] = match;
  const cleanText = text.replace(markerRegex, '').trim();

  const triggerDays = parseInt(diasGatilhoStr, 10);
  if (!nome.trim() || !VALID_TRIGGER_TYPES.has(gatilho) || !VALID_AUTOMATION_ACTIONS.has(acao) || triggerDays < 1) {
    return { cleanText, proposedAutomation: null };
  }

  const result: { name: string; triggerType: string; triggerDays: number; actionType: string; actionValue?: string } = {
    name: nome.trim(),
    triggerType: gatilho,
    triggerDays,
    actionType: acao,
  };
  if (acao === 'set_status' && valorAcao && VALID_TASK_STATUSES.has(valorAcao)) {
    result.actionValue = valorAcao;
  }

  return { cleanText, proposedAutomation: result };
}

// Defesa em profundidade (Fase 7 — formato de resposta premium): remove
// QUALQUER marcador interno residual `[[...]]` que porventura escape da
// extração estruturada (ex.: quando o modelo não segue o formato exato e
// coloca a marcação no meio do texto, ou adiciona conteúdo depois dela). É
// a última barreira garantindo que o usuário nunca veja tokens técnicos.
function stripRawActionMarkers(text: string): string {
  return text.replace(/\[\[[^\]]*\]\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

// O systemPrompt do chat instrui a IA a terminar a resposta com uma marcação
// crua tipo `[[SUGERIR_TAREFA titulo="..." ...]]` ou `[[CRIAR_REVISÃO ...]]`,
// que o backend sempre removeu antes de mostrar a resposta (extractSuggestedTask/
// extractCompositeReview). Em streaming isso quebraria: sem esse filtro, o
// usuário veria a sintaxe da marcação sendo digitada, caractere a caractere,
// antes dela sumir no fim. Como as marcações só aparecem numa linha própria
// no FIM da resposta (nunca no meio de uma frase), a regra é simples e segura:
// assim que "[[" aparece no texto acumulado, para de liberar chunks pro
// cliente e passa a só reter — o texto retido é processado depois, junto com
// o fullText completo, no evento "done".
function createMarkerSafeChunkFilter(onSafeChunk: (text: string) => void): (rawChunk: string) => void {
  let pending = '';
  let markerDetected = false;

  const KNOWN_MARKERS = /\[\[(?:SUGERIR_TAREFA|CONCLUIR_TAREFA|REAGENDAR_TAREFA|LIGAR_META|REAGENDAR_LOTE|CONCLUIR_LOTE|CRIAR_REVISÃO|PROPOR_AUTOMACAO|FONTE)\b/;

  return (rawChunk: string) => {
    if (markerDetected) return;

    pending += rawChunk;
    const markerStart = pending.search(KNOWN_MARKERS);

    if (markerStart === -1) {
      // Nenhum "[[" visível ainda. Libera tudo exceto o último caractere,
      // porque um "[" sozinho no fim do buffer pode ser a primeira metade de
      // um "[[" que só vai chegar no próximo chunk de rede.
      const safeLen = Math.max(0, pending.length - 1);
      if (safeLen > 0) {
        onSafeChunk(pending.slice(0, safeLen));
        pending = pending.slice(safeLen);
      }
    } else {
      // Achou o início de uma marcação: libera só o que vem antes dela e
      // entra em modo retenção pro resto da stream.
      if (markerStart > 0) onSafeChunk(pending.slice(0, markerStart));
      markerDetected = true;
    }
  };
}

app.post('/api/ai/test-key', async (req, res) => {
  const { apiKey, provider } = req.body || {};
  if (provider === 'integrated') {
    return res.json({ ok: true, message: 'Provedor integrado ativo e pronto para uso.' });
  }

  if (!apiKey || !apiKey.trim()) {
    return res.status(400).json({ ok: false, error: 'Chave API não informada.' });
  }

  try {
    const result = await callLLM('Teste de conexão', 'Responda apenas: OK', apiKey.trim(), provider);
    return res.json({ ok: true, message: `Conexão bem-sucedida com ${provider} (${result.provider}).` });
  } catch (err: any) {
    return res.json({ ok: false, error: err.message || 'Falha ao validar a chave API.' });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  const { messages = [], context = {}, userApiKey, userProvider, userModel, summarizedContext, skillSystemPrompt, agent } = req.body as ChatRequestBody;

  if (!messages || messages.length === 0) {
    return res.status(400).json({ error: 'Messages are required.' });
  }

  // Cabeçalhos SSE precisam ir antes de qualquer res.write. X-Accel-Buffering
  // desativa o buffering do Nginx (se o deploy usar um na frente do Node),
  // que senão segura os chunks até acumular um bloco e mata o efeito de
  // streaming em produção mesmo com o backend correto.
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  // Se o usuário fechar o assistente ou navegar pra outra tela no meio da
  // resposta, para de escrever no socket (ele já foi encerrado do outro
  // lado) — evita um ECONNRESET/erro não tratado subindo do res.write.
  let clientDisconnected = false;
  req.on('close', () => { clientDisconnected = true; });
  let llmStartedAt = 0;

  try {
    const lastUserMessage = messages[messages.length - 1]?.content ?? '';
    // F6.4 — a pergunta atual vira query de recuperação das notas mais
    // relevantes, cujo conteúdo entra no snapshot (NOTAS RELEVANTES).
    const contextStr = buildWorkspaceSnapshot(context, lastUserMessage);

    // C2: antes o botão "Executar" aparecia em TODA resposta e sempre criava a
    // mesma tarefa fixa ("Tarefa sugerida pela IA"), sem relação com o que a IA
    // escreveu. Agora a IA marca explicitamente quando está de fato sugerindo
    // uma tarefa concreta, numa linha própria no fim da resposta — só aí o
    // botão aparece, com o título/prioridade/categoria reais da sugestão.
    //
    // Fase 3 — Copiloto de Ações Compostas: a IA também pode rascunhar uma
    // revisão semanal completa ao final da resposta usando [[CRIAR_REVISÃO ...]].
    const systemPrompt = `Você é o "NEXO AI", um assistente pessoal de produtividade inteligente, direto e motivador. Responda sempre em português brasileiro. Seja conciso e prático. Use o contexto do workspace abaixo para dar respostas específicas e acionáveis — cite tarefas, metas e hábitos pelo nome quando fizer sentido, em vez de falar em termos genéricos.

# 1. Formato de resposta (obrigatório)
Responda como um assistente premium e humano — linguagem natural, curta e objetiva. A resposta deve parecer escrita por uma pessoa, nunca um log, um formulário preenchido ou um depurador.

Quando sua resposta envolver AÇÃO sobre tarefas (concluir, reagendar, ligar a uma meta, criar, ou operar em várias ao mesmo tempo), siga este fluxo natural, SEM rótulos mecânicos nem cabeçalhos como "Resumo da análise:", "Tarefas afetadas:" etc.:

1. Comece com UMA frase curta e direta sobre o que você identificou e por quê.
2. Liste as tarefas afetadas em bullets simples (uma linha por tarefa), escrevendo os detalhes no corpo da frase, de forma natural — ex.: "• Baixar app de inglês (prioridade alta, vence em 6 dias)". Organize pela prioridade.
3. Proponha a ação como sugestão ("Posso reagendar...", "Recomendo...", "Sugiro..."), nunca como comando.
4. Encerre com UMA única pergunta de confirmação simples. Nunca pergunte a mesma coisa duas vezes na mesma resposta.

Regras de apresentação (invioláveis):
- NUNCA mostre ids técnicos ou identificadores internos (ex.: "t_ai_3qwaf7p").
- NUNCA use notação de colchetes com pares chave/valor como "[prioridade: high, categoria: Estudos, prazo: vence em 6 dias]".
- NUNCA mostre colchetes duplos ([[...]]), comandos internos, tokens, blocos de execução ou numeração técnica.
- NUNCA explique a mecânica interna (marcações, extração, streaming, provedores). O usuário só precisa saber: o que foi identificado, o que será feito e o impacto da mudança.
- Não repita a mesma lista duas vezes; não enumere tarefas fora do contexto; não use listas numeradas.

# 2. Ações estruturadas (SOMENTE marcação interna, nunca visível)
Toda ação estruturada deve ser emitida APENAS como UMA linha própria no FINAL da resposta, num dos formatos exatos abaixo. Essa linha é o único lugar onde a sintaxe técnica pode aparecer — ela nunca deve vir no meio do texto, nem ser precedida de explicação, nem ser seguida de repetição da lista. NUNCA escreva essas marcações dentro do texto visível da resposta; você só as anexa no fim.

- Quando — e SOMENTE quando — sua resposta sugerir uma tarefa nova e concreta que o usuário poderia criar agora, anexe ao final UMA linha exata:
  [[SUGERIR_TAREFA titulo="..." prioridade="low|medium|high|critical" categoria="Trabalho|Pessoal|Saúde|Finanças|Estudos" dataLimite="YYYY-MM-DD" metaId="..."]]
  Os campos dataLimite e metaId são opcionais — inclua dataLimite quando o usuário mencionar uma data específica, e metaId (com o id exato da meta listada no contexto) quando a tarefa estiver relacionada a uma meta existente. Não anexe essa linha se a resposta for só análise, opinião ou não envolver uma tarefa nova específica.

- Quando o usuário pedir para rascunhar ou criar a Revisão Semanal completa, após seu texto explicativo, anexe ao final UMA linha exata (sem quebras de linha dentro):
  [[CRIAR_REVISÃO inicio="YYYY-MM-DD" fim="YYYY-MM-DD" pontuacao=N aprendizados="..." focos="foco 1|foco 2|foco 3"]]
  Onde: pontuacao é um número de 1 a 5 (bem-estar geral da semana), aprendizados é um parágrafo conciso com as lições da semana, e focos são até 3 prioridades para a próxima semana separadas por |. Use as datas reais do contexto.

- Quando o usuário pedir explicitamente para CONCLUIR, REAGENDAR ou LIGAR A UMA META uma tarefa que já existe (ex.: "marca X como feita", "joga Y pra sexta", "liga essa tarefa à minha meta Z"), identifique a tarefa certa pela lista "TAREFAS PENDENTES" do contexto e anexe ao final UMA das linhas exatas a seguir — nunca invente um id que não esteja listado no contexto; se não tiver certeza de qual tarefa o usuário quer dizer, pergunte antes de emitir a marcação:
  [[CONCLUIR_TAREFA id="..." titulo="..."]]
  [[REAGENDAR_TAREFA id="..." titulo="..." novaData="YYYY-MM-DD"]]
  [[LIGAR_META id="..." titulo="..." metaId="..." metaTitulo="..."]]
  Use o id e o título EXATOS como aparecem no contexto (tarefas em "TAREFAS PENDENTES", metas em "METAS ATIVAS"). Emita no máximo uma dessas linhas por resposta, e nunca junto com [[SUGERIR_TAREFA]] ou [[CRIAR_REVISÃO]] na mesma resposta.

- Quando o usuário pedir para operar em MÚLTIPLAS tarefas ao mesmo tempo (ex.: "reagenda todas as atrasadas para segunda", "marca estas como feitas"), use as versões em lote — com os ids separados por vírgula e os títulos separados por pipe (|) na mesma ordem:
  [[REAGENDAR_LOTE ids="id1,id2,id3" titulos="título1|título2|título3" novaData="YYYY-MM-DD"]]
  [[CONCLUIR_LOTE ids="id1,id2,id3" titulos="título1|título2|título3"]]
  Use os ids e títulos EXATOS como aparecem no contexto, na mesma ordem. Emita no máximo uma linha por resposta.

- Quando o usuário pedir para REPLANEAR a semana ou aliviar uma semana sobrecarregada (ex.: "a minha semana está cheia, replaneia", "espalha melhor essas tarefas"), compare as tarefas pendentes com prazo nesta semana com o ritmo realista de conclusão e anexe ao final UMA linha [[REAGENDAR_LOTE ids="..." titulos="..." novaData="YYYY-MM-DD"]] movendo as tarefas de MENOR prioridade (ou as mais adiáveis, nunca as críticas) para um dia da PRÓXIMA semana com folga. Use ids e títulos EXATOS da lista "TAREFAS PENDENTES", na mesma ordem. Nunca inventar ids. Não combine com outros marcadores na mesma resposta.

- Quando o usuário descrever um padrão repetitivo de gestão de tarefas que poderia virar uma regra automática (ex.: "tarefas que atrasam 2 dias deviam subir de prioridade", "tarefas paradas em Andamento há 3 dias deviam voltar pra A Fazer"), anexe ao final UMA linha exata:
  [[PROPOR_AUTOMACAO nome="..." gatilho="overdue|stale_in_progress" diasGatilho=N acao="raise_priority|set_status" valorAcao="taskStatus"]]
  Onde: gatilho overdue = tarefa atrasa N dias; stale_in_progress = tarefa presa em "Em Andamento" há N dias; acao raise_priority = elevar a prioridade; set_status = mudar o status (valorAcao obrigatório neste caso, um de todo|in_progress|completed|postponed). O nome deve descrever a regra em linguagem natural. Só proponha quando o usuário pedir explicitamente que algo aconteça automaticamente — nunca invente uma automação sem pedido. Não combine com outros marcadores na mesma resposta.

- Quando responder com base no conteúdo de uma ou mais notas da secção "NOTAS RELEVANTES PARA A PERGUNTA", cite a fonte ao final da resposta, numa linha própria (uma por nota, usando o título EXATO da etiqueta [FONTE: ...]):
  [[FONTE nota="título exato da nota"]]
  Nunca invente uma fonte que não esteja na secção "NOTAS RELEVANTES PARA A PERGUNTA". Não combine esta marcação com as de ação (SUGERIR_TAREFA, CONCLUIR_TAREFA, etc.) na mesma resposta.${contextStr}`;

    // IA-08 / IA-07 — compõe o system prompt efetivo em camadas sobre o prompt
    // base: persona+escopo do agente e a skill ativa da mensagem.
    let effectiveSystemPrompt = systemPrompt;
    if (agent?.systemPrompt) {
      effectiveSystemPrompt = `Você está operando como o agente "${agent.name}".\nPersona e regras do agente: ${agent.systemPrompt}\n\n${effectiveSystemPrompt}`;
    }
    if (agent?.allowedActions && agent.allowedActions.length > 0) {
      effectiveSystemPrompt += `\n\n# Escopo restrito do agente (obrigatório)\nComo este agente, você SÓ pode propor as seguintes ações: ${agent.allowedActions.join(', ')}. Nunca emita marcação interna de ação fora dessa lista. Se o pedido exigir uma ação fora do escopo, explique de forma natural que não pode realizá-la e sugira uma alternativa permitida.`;
    }
    if (skillSystemPrompt) {
      effectiveSystemPrompt += `\n\n# Skill ativa (instruções específicas desta mensagem)\n${skillSystemPrompt}`;
    }

    const historyStr = messages
      .slice(0, -1)
      .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
      .join('\n');

    const summaryPrefix = summarizedContext ? `[Resumo da conversa anterior: ${summarizedContext}]\n\n` : '';
    const fullPrompt = summaryPrefix + (historyStr ? `${historyStr}\nUsuário: ${lastUserMessage}` : lastUserMessage);

    const emitSafeChunk = createMarkerSafeChunkFilter((text) => {
      if (!clientDisconnected) sendEvent('chunk', { text });
    });

    // F6.2 — telemetria: mede a latência da chamada de LLM e regista o
    // resultado (provider + ok) para o /api/ai/stats agregar.
    llmStartedAt = Date.now();
    const { fullText, provider } = await callLLMStream(
      fullPrompt,
      effectiveSystemPrompt,
      emitSafeChunk,
      userApiKey,
      userProvider,
      userModel
    );
    recordTelemetry(provider, Date.now() - llmStartedAt, true);

    // Cadeia de extração de marcações, na ordem de prioridade: revisão
    // composta primeiro (Fase 3), depois ação confirmável sobre tarefa
    // existente (Fase 18), automação proposta (Fase 6.1), e só por último
    // sugestão de tarefa NOVA (C2) — o systemPrompt já instrui o modelo a
    // emitir no máximo uma marcação por resposta, então isto é uma cadeia de
    // fallback, não uma combinação.
    const { cleanText, compositeAction } = extractCompositeReview(fullText);

    let reply = cleanText;
    let suggestedTask: ReturnType<typeof extractSuggestedTask>['suggestedTask'] = null;
    let confirmableAction: ConfirmableActionResult | null = null;
    let proposedAutomation: ReturnType<typeof extractProposedAutomation>['proposedAutomation'] = null;

    if (!compositeAction) {
      const confirmableResult = extractConfirmableAction(reply);
      if (confirmableResult.confirmableAction) {
        reply = confirmableResult.cleanText;
        confirmableAction = confirmableResult.confirmableAction;
      } else {
        const automationResult = extractProposedAutomation(reply);
        if (automationResult.proposedAutomation) {
          reply = automationResult.cleanText;
          proposedAutomation = automationResult.proposedAutomation;
        } else {
          const suggestedResult = extractSuggestedTask(reply);
          reply = suggestedResult.reply;
          suggestedTask = suggestedResult.suggestedTask;
        }
      }
    }

    // IA-07 — impõe o escopo de ações do agente: ações fora do `allowedActions`
    // são descartadas do payload estruturado (o texto continua limpo; a UI
    // simplesmente não oferece o botão de confirmação). allowedActions vazio ou
    // ausente = sem restrição (não existe UI para editá-lo ainda).
    const agentAllowed =
      agent?.allowedActions && agent.allowedActions.length > 0 ? new Set(agent.allowedActions) : null;
    const agentAllows = (kind: string) => !agentAllowed || agentAllowed.has(kind);
    if (confirmableAction && !agentAllows(confirmableAction.type)) confirmableAction = null;
    if (suggestedTask && !agentAllows('suggest_task')) suggestedTask = null;
    if (proposedAutomation && !agentAllows('propose_automation')) proposedAutomation = null;

    // F6.4 — citação de fonte: independente das ações, extrai [[FONTE ...]]
    // da resposta final. A extração corre depois da cadeia de ações porque a
    // citação pode coexistir com uma única ação (o systemPrompt já manda não
    // combinar; isto é só defesa em profundidade).
    const sourceResult = extractSources(reply);
    reply = sourceResult.cleanText;

    // Fase 7 — garante que nenhum marcador interno [[...]] residual chegue ao
    // usuário, mesmo quando a extração estruturada acima não o capturou.
    reply = stripRawActionMarkers(reply);

    if (!clientDisconnected) {
      sendEvent('done', { reply, suggestedTask, compositeAction: compositeAction || null, confirmableAction, proposedAutomation, sources: sourceResult.sources, provider });
    }

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error in AI chat:', error);
    recordTelemetry(userProvider || 'unknown', llmStartedAt > 0 ? Date.now() - llmStartedAt : 0, false);
    if (!clientDisconnected) sendEvent('error', { error: message });
  } finally {
    res.end();
  }
});

// ---------------------------------------------------------------------------
// Fase 6.2 — Observabilidade básica
// ---------------------------------------------------------------------------

// Agrega a telemetria em memória: total de chamadas, erros e por-provider
// (calls, erros, latência média). É a base para decidir sobre modelo/limites
// com dados objetivos, em vez de achismo.
app.get('/api/ai/stats', (req, res) => {
  const byProvider: Record<string, { calls: number; errors: number; totalLatencyMs: number }> = {};
  for (const t of telemetry) {
    const p = t.provider || 'unknown';
    const entry = byProvider[p] ?? (byProvider[p] = { calls: 0, errors: 0, totalLatencyMs: 0 });
    entry.calls += 1;
    if (!t.ok) entry.errors += 1;
    entry.totalLatencyMs += t.latencyMs;
  }

  const providers = Object.entries(byProvider).map(([provider, s]) => ({
    provider,
    calls: s.calls,
    errors: s.errors,
    avgLatencyMs: s.calls > 0 ? Math.round(s.totalLatencyMs / s.calls) : 0,
  })).sort((a, b) => b.calls - a.calls);

  const up = feedback.filter(f => f.rating === 'up').length;
  const down = feedback.filter(f => f.rating === 'down').length;

  res.json({
    total: telemetry.length,
    errors: telemetry.filter(t => !t.ok).length,
    providers,
    feedback: { up, down },
  });
});

// Feedback simples por resposta (👍/👎). Fire-and-forget do cliente; o corpo
// carrega o provider que respondeu e a nota. Fica retido em memória junto com
// a telemetria (mesmo ciclo de vida: reiniciar o servidor zera).
app.post('/api/ai/feedback', (req, res) => {
  const { provider, rating } = req.body ?? {};
  if (rating !== 'up' && rating !== 'down') {
    return res.status(400).json({ error: 'rating deve ser "up" ou "down".' });
  }
  feedback.push({ provider: provider || 'unknown', rating, ts: Date.now() });
  if (feedback.length > 500) feedback.shift();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// NEXO AI — Rotas de Sessões, Agentes e Catálogo de Skills
// ---------------------------------------------------------------------------

app.get('/api/ai/sessions', async (req, res) => {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.json({ sessions: [] });
  }
  if (!supabaseAdmin) {
    return res.json({ sessions: [] });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('ai_sessions')
      .select('*')
      .eq('user_id', userId)
      .is('archived_at', null)
      .order('last_message_at', { ascending: false });

    if (error) throw error;
    res.json({ sessions: data || [] });
  } catch (err) {
    console.error('[server] Erro ao buscar ai_sessions:', err);
    res.json({ sessions: [] });
  }
});

app.post('/api/ai/sessions', async (req, res) => {
  const userId = await getAuthenticatedUserId(req);
  const { title, mode, provider, model, skillId, agentId } = req.body || {};

  const id = 'sess_' + Math.random().toString(36).substring(2, 9);
  const newSession = {
    id,
    user_id: userId || 'anonymous',
    title: title || 'Nova conversa',
    mode: mode || 'ask',
    provider: provider || 'integrated',
    model: model || '',
    skill_id: skillId || null,
    agent_id: agentId || null,
    last_message_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  if (userId && supabaseAdmin) {
    try {
      await supabaseAdmin.from('ai_sessions').insert(newSession);
    } catch (e) {
      console.warn('[server] Falha ao inserir em ai_sessions no BD:', e);
    }
  }

  res.json({ session: newSession });
});

app.patch('/api/ai/sessions/:id', async (req, res) => {
  const userId = await getAuthenticatedUserId(req);
  const sessionId = req.params.id;
  const { title, summary, archivedAt } = req.body || {};

  if (userId && supabaseAdmin) {
    const payload: Record<string, unknown> = {};
    if (title !== undefined) payload.title = title;
    if (summary !== undefined) payload.summary = summary;
    if (archivedAt !== undefined) payload.archived_at = archivedAt;

    try {
      await supabaseAdmin.from('ai_sessions').update(payload).eq('id', sessionId).eq('user_id', userId);
    } catch (e) {
      console.warn('[server] Falha ao atualizar ai_sessions:', e);
    }
  }

  res.json({ ok: true });
});

app.delete('/api/ai/sessions/:id', async (req, res) => {
  const userId = await getAuthenticatedUserId(req);
  const sessionId = req.params.id;

  if (userId && supabaseAdmin) {
    try {
      await supabaseAdmin.from('ai_session_messages').delete().eq('session_id', sessionId);
      await supabaseAdmin.from('ai_sessions').delete().eq('id', sessionId).eq('user_id', userId);
    } catch (e) {
      console.warn('[server] Falha ao excluir ai_sessions:', e);
    }
  }

  res.json({ ok: true });
});

app.get('/api/ai/catalog', (_req, res) => {
  const skills = [
    { id: 'skill_revisao_semanal', slug: 'revisao-semanal', name: 'Revisão Semanal', description: 'Analisa conquistas da semana e projeta os próximos focos.', icon: 'summarize', enabled: true },
    { id: 'skill_meta_guiada', slug: 'meta-guiada', name: 'Meta Guiada com Marcos', description: 'Cria meta estruturada com marcos e tarefas.', icon: 'flag', enabled: true },
    { id: 'skill_detectar_padroes', slug: 'detectar-padroes', name: 'Detectar Padrões', description: 'Identifica gargalos e hábitos interrompidos.', icon: 'monitoring', enabled: true, isBeta: true },
    { id: 'skill_planejar_dia', slug: 'planejar-dia', name: 'Planejar o Dia', description: 'Organiza prioridades e agenda do dia.', icon: 'today', enabled: true },
    { id: 'skill_resumo_contexto', slug: 'resumo-contexto', name: 'Resumir Workspace', description: 'Panorama geral do workspace.', icon: 'auto_stories', enabled: true },
    { id: 'skill_criar_automacao', slug: 'criar-automacao', name: 'Propor Automação', description: 'Cria regras automáticas por estagnação.', icon: 'bolt', enabled: true },
  ];

  res.json({ skills });
});


// ---------------------------------------------------------------------------
// Endpoint 1: Generate Weekly Review Suggestions Draft
// ---------------------------------------------------------------------------

app.post('/api/gemini/generate-review', async (req, res) => {
  try {
    const { tasks = [], goals = [], habits = [], userApiKey, userProvider, userModel } = req.body as ReviewRequestBody;

    const taskSummary = tasks
      .map(t => `Task: "${t.title}" | Status: ${t.status} | Priority: ${t.priority} | Category: ${t.category}`)
      .join('\n');

    const goalSummary = goals
      .map(g => `Goal: "${g.title}" | Category: ${g.category} | Progress: ${g.progress}% | Target: ${g.targetDate}`)
      .join('\n');

    const habitSummary = habits
      .map(h => `Habit: "${h.title}" | Streak: ${h.streak} days | Category: ${h.category}`)
      .join('\n');

    const prompt = `Analise os dados de produtividade do usuário e retorne um JSON com: lessonsLearned (parágrafo de aprendizados), p1, p2, p3 (3 prioridades para próxima semana).

TAREFAS:
${taskSummary || 'Nenhuma tarefa.'}

METAS:
${goalSummary || 'Nenhuma meta.'}

HÁBITOS:
${habitSummary || 'Nenhum hábito.'}

Responda APENAS com JSON válido no formato: {"lessonsLearned":"...","p1":"...","p2":"...","p3":"..."}`;

    const systemPrompt = 'Você é um consultor de produtividade especialista. Responda sempre em português. Retorne APENAS JSON válido, sem markdown.';

    const resultText = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const jsonMatch = resultText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response from LLM');

    res.json(JSON.parse(jsonMatch[0]));

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error generating weekly review:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Endpoint 2: Suggest Category and Priority for a Task
// ---------------------------------------------------------------------------

app.post('/api/gemini/suggest-task', async (req, res) => {
  try {
    const { title, recentTasks = [], userApiKey, userProvider, userModel } = req.body as SuggestTaskRequestBody;

    if (!title?.trim()) {
      return res.status(400).json({ error: 'Title is required.' });
    }

    let contextStr = '';
    if (recentTasks.length > 0) {
      const formattedTasks = recentTasks
        .map(t => `- "${t.title}" -> Categoria: ${t.category}, Prioridade: ${t.priority}`)
        .join('\n');
      contextStr = `\n\nEXEMPLOS DE TAREFAS RECENTES DO USUÁRIO (para aprender o padrão):\n${formattedTasks}`;
    }

    const prompt = `Analise o título de tarefa "${title}" e retorne JSON com category (uma de: Trabalho, Pessoal, Saúde, Finanças, Estudos) e priority (uma de: low, medium, high, critical). Use os exemplos de tarefas recentes como guia de estilo/categorização do usuário.${contextStr}

Responda APENAS com JSON válido: {"category":"...","priority":"..."}`;

    const systemPrompt = 'Você é um assistente de triagem de tarefas. Retorne APENAS JSON válido, sem markdown.';

    const resultText = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const jsonMatch = resultText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response from LLM');

    res.json(JSON.parse(jsonMatch[0]));

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error suggesting task attributes:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Endpoint 3: Detect Habits Patterns and trends
// ---------------------------------------------------------------------------

app.post('/api/gemini/detect-patterns', async (req, res) => {
  try {
    const { habits = [], userApiKey, userProvider, userModel } = req.body as DetectPatternsRequestBody;

    const habitsLog = habits
      .map(h => {
        const historyInfo = h.history?.length
          ? `| Histórico: ${h.history.slice(-30).join(', ')}` // last 30 entries
          : '';
        return `Hábito: "${h.title}" | Streak: ${h.streak} dias | Categoria: ${h.category} ${historyInfo}`;
      })
      .join('\n');

    const prompt = `Analise os hábitos abaixo e retorne JSON com insights (array de objetos com habitId, habitTitle, text) e generalRecommendations (string).
Identifique padrões temporais reais usando o histórico de datas fornecido.

${habitsLog || 'Nenhum hábito monitorado.'}

Responda APENAS com JSON válido: {"insights":[{"habitId":"...","habitTitle":"...","text":"..."}],"generalRecommendations":"..."}`;

    const systemPrompt = 'Você é um analista comportamental especialista em formação de hábitos. Responda em português. Retorne APENAS JSON válido, sem markdown.';

    const resultText = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const jsonMatch = resultText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response from LLM');

    res.json(JSON.parse(jsonMatch[0]));

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error detecting habit patterns:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Endpoint 4: Onboarding guiado — gera meta + tarefas iniciais a partir de
// só duas respostas do usuário (área de foco, horizonte de tempo)
// ---------------------------------------------------------------------------

const VALID_TIMEFRAMES = new Set(['short', 'medium', 'long']);

// Soma dias a uma data YYYY-MM-DD sem depender de fuso — usa meio-dia UTC
// pra evitar o clássico bug de virar o dia errado perto da meia-noite.
function addDaysToDateStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

app.post('/api/gemini/onboarding-plan', async (req, res) => {
  try {
    const { area, horizonte, todayStr, userApiKey, userProvider, userModel } = req.body as OnboardingPlanRequestBody;

    if (!area?.trim()) {
      return res.status(400).json({ error: 'A área de foco é obrigatória.' });
    }

    const today = todayStr && /^\d{4}-\d{2}-\d{2}$/.test(todayStr) ? todayStr : new Date().toISOString().slice(0, 10);

    const prompt = `O usuário é novo no app e quer ajuda pra começar. Ele descreveu a área de foco e o horizonte de tempo abaixo. Gere UMA meta concreta, de 3 a 5 MARCOS INTERMÉDIOS (milestones) que façam sentido como etapas da meta, e de 3 a 5 tarefas iniciais e acionáveis pra começar a persegui-la, com prazos realistas dentro do horizonte informado.

ÁREA DE FOCO: "${area.trim()}"
HORIZONTE: "${horizonte.trim() || 'não especificado, assuma 3 meses'}"
DATA DE HOJE: ${today}

Responda APENAS com JSON válido neste formato exato:
{"goal":{"title":"...","category":"Trabalho|Pessoal|Saúde|Finanças|Estudos","timeFrame":"short|medium|long","targetDate":"YYYY-MM-DD","milestones":["marco 1","marco 2","marco 3"]},"tasks":[{"title":"...","priority":"low|medium|high|critical","category":"Trabalho|Pessoal|Saúde|Finanças|Estudos","dueDate":"YYYY-MM-DD"}]}
Onde timeFrame é short (até ~1 mês), medium (1-6 meses) ou long (6+ meses) conforme o horizonte informado, milestones são 3 a 5 frases curtas que marcam o progresso da meta, e todas as datas são reais, no formato YYYY-MM-DD, e nunca anteriores a ${today}.`;

    const systemPrompt = 'Você é um coach de produtividade que ajuda usuários novos a dar os primeiros passos. Responda em português. Retorne APENAS JSON válido, sem markdown.';

    const resultText = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const jsonMatch = resultText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response from LLM');

    const parsed = JSON.parse(jsonMatch[0]) as {
      goal?: { title?: string; category?: string; timeFrame?: string; targetDate?: string; milestones?: string[] };
      tasks?: Array<{ title?: string; priority?: string; category?: string; dueDate?: string }>;
    };

    // Diferente dos outros três endpoints (que só repassam o JSON adiante e
    // deixam o frontend lidar com o formulário/<select> como rede de
    // segurança), aqui o resultado vai direto virar um Goal + Tasks reais no
    // estado do app assim que o usuário confirmar — sem um <select> no meio
    // pra barrar um valor de enum inválido. Por isso valida e aplica
    // fallback aqui, em vez de confiar cegamente no que o modelo devolveu.
    const fallbackTargetDate = addDaysToDateStr(today, 90);
    const goalTitle = parsed.goal?.title?.trim() || `Avançar em: ${area.trim()}`;
    // Marcos (milestones) vêm como string[] do modelo; são sanitizados aqui
    // (trim + filtro de vazios + máximo 5) e repassados ao frontend, que os
    // mostra na prévia antes de o usuário confirmar a criação da meta.
    const milestones = (parsed.goal?.milestones || [])
      .map(m => (typeof m === 'string' ? m.trim() : ''))
      .filter(Boolean)
      .slice(0, 5);
    const goal = {
      title: goalTitle,
      category: VALID_CATEGORIES.has(parsed.goal?.category || '') ? parsed.goal!.category! : 'Pessoal',
      timeFrame: VALID_TIMEFRAMES.has(parsed.goal?.timeFrame || '') ? parsed.goal!.timeFrame! : 'medium',
      targetDate: parsed.goal?.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.goal.targetDate) && parsed.goal.targetDate >= today
        ? parsed.goal.targetDate
        : fallbackTargetDate,
      milestones,
    };

    const tasks = (parsed.tasks || [])
      .filter(t => t.title?.trim())
      .slice(0, 5)
      .map(t => ({
        title: t.title!.trim(),
        priority: VALID_PRIORITIES.has(t.priority || '') ? t.priority! : 'medium',
        category: VALID_CATEGORIES.has(t.category || '') ? t.category! : goal.category,
        dueDate: t.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) && t.dueDate >= today ? t.dueDate : addDaysToDateStr(today, 7),
      }));

    if (tasks.length === 0) throw new Error('A IA não gerou nenhuma tarefa válida. Tente descrever a área de foco de outro jeito.');

    res.json({ goal, tasks });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error generating onboarding plan:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Fase 11.2 — Sistema de Notificações (a lacuna nº1 do plano de correção)
// ---------------------------------------------------------------------------
// Antes disto: zero implementação — sem cron, sem email, sem push. As
// preferências ("alertar tarefas críticas", "sequência de hábitos",
// "lembrete de hidratação") viviam só em localStorage, sem nenhum sistema
// de envio por trás.
//
// O que existe agora:
// - `sendEmail`: envia via API HTTP da Resend (fetch nativo, sem dependência
//   nova) quando RESEND_API_KEY está configurada. Sem a chave, loga um aviso
//   e não envia nada — não há como testar entrega real de email neste
//   ambiente, então isto precisa ser configurado e validado em produção.
// - `runDigestCycle`: roda periodicamente (setInterval, processo único),
//   olha `notification_preferences` de todo mundo via service role, calcula
//   tarefas de hoje/atrasadas e hábitos diários em risco de quebrar a
//   sequência, e manda no máximo 1 digest por usuário por dia — a
//   idempotência vem de `notification_log` (UNIQUE user+tipo+data), não de
//   uma variável em memória, então sobrevive a reinícios do processo.
//
// LIMITAÇÃO CONHECIDA: o horário de disparo (`DIGEST_HOUR_UTC`) é único pro
// servidor inteiro — não considera o fuso horário de cada usuário. Isso é
// aceitável como v1, mas é a próxima melhoria óbvia (guardar timezone por
// usuário em notification_preferences). Também depende do processo Node
// ficar de pé continuamente; num deploy serverless isto precisaria virar um
// cron job externo chamando um endpoint, não um setInterval.
// ---------------------------------------------------------------------------

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Organiza <onboarding@resend.dev>';
const DIGEST_HOUR_UTC = Number(process.env.DIGEST_HOUR_UTC ?? 8);

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.warn(`[notifications] RESEND_API_KEY não configurada — email "${subject}" para ${to} não foi enviado (apenas logado).`);
    return false;
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ from: RESEND_FROM_EMAIL, to, subject, html }),
    });
    if (!response.ok) {
      console.error(`[notifications] Falha ao enviar email via Resend: ${response.status} ${await response.text()}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[notifications] Erro de conexão ao enviar email:', e);
    return false;
  }
}

async function alreadySentToday(userId: string, notificationType: string, todayStr: string): Promise<boolean> {
  if (!supabaseAdmin) return true; // sem admin client, não arrisca mandar nada
  const { data } = await supabaseAdmin
    .from('notification_log')
    .select('id')
    .eq('user_id', userId)
    .eq('notification_type', notificationType)
    .eq('sent_for_date', todayStr)
    .maybeSingle();
  return !!data;
}

async function markSent(userId: string, notificationType: string, todayStr: string): Promise<void> {
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin
    .from('notification_log')
    .insert({ user_id: userId, notification_type: notificationType, sent_for_date: todayStr });
  if (error) console.error('[notifications] Falha ao registar envio no notification_log:', error);
}

interface NotificationPrefRow {
  user_id: string;
  email: string | null;
  email_enabled: boolean;
  daily_digest: boolean;
  streak_risk_alert: boolean;
}

async function buildDigestForUser(userId: string, todayStr: string): Promise<{ subject: string; html: string } | null> {
  if (!supabaseAdmin) return null;

  const [{ data: tasks }, { data: habits }, { data: todayEntries }] = await Promise.all([
    supabaseAdmin.from('tasks').select('title, status, due_date, priority').eq('user_id', userId),
    supabaseAdmin.from('habits').select('id, name, streak, frequency').eq('user_id', userId).eq('frequency', 'daily'),
    supabaseAdmin.from('habit_entries').select('habit_id').eq('user_id', userId).eq('entry_date', todayStr),
  ]);

  const doneToday = new Set((todayEntries || []).map(e => e.habit_id));
  const dueDateOf = (t: { due_date: string | null }) => (t.due_date || '').slice(0, 10);
  const dueToday = (tasks || []).filter(t => t.status !== 'completed' && dueDateOf(t) === todayStr);
  const overdue = (tasks || []).filter(t => t.status !== 'completed' && dueDateOf(t) && dueDateOf(t) < todayStr);
  const habitsAtRisk = (habits || []).filter(h => (h.streak || 0) > 0 && !doneToday.has(h.id));

  if (dueToday.length === 0 && overdue.length === 0 && habitsAtRisk.length === 0) {
    return null; // nada relevante pra reportar hoje — não manda email vazio
  }

  const listItem = (t: string) => `<li style="margin:2px 0;">${t}</li>`;

  const sections: string[] = [];
  if (dueToday.length > 0) {
    sections.push(`<p><strong>Tarefas para hoje (${dueToday.length}):</strong></p><ul>${dueToday.map(t => listItem(t.title)).join('')}</ul>`);
  }
  if (overdue.length > 0) {
    sections.push(`<p><strong>Tarefas atrasadas (${overdue.length}):</strong></p><ul>${overdue.map(t => listItem(t.title)).join('')}</ul>`);
  }
  if (habitsAtRisk.length > 0) {
    sections.push(`<p><strong>Sequências de hábito em risco hoje (${habitsAtRisk.length}):</strong></p><ul>${habitsAtRisk.map(h => listItem(`${h.name} (sequência de ${h.streak} dias)`)).join('')}</ul>`);
  }

  return {
    subject: `Organiza — seu resumo do dia (${todayStr})`,
    html: `<div style="font-family:sans-serif;font-size:14px;color:#222;">${sections.join('')}<p style="color:#888;font-size:12px;">Você recebeu este email porque ativou o resumo diário nas Configurações do Organiza.</p></div>`,
  };
}

// Fase 6.3 — Briefing diário proativo dentro do produto. Reaproveita as mesmas
// consultas do buildDigestForUser (mesma base determinística que alimenta o
// email), mas devolve dados ESTRUTURADOS com os ids reais, pro DailyBriefingCard
// poder oferecer ações confirmáveis (concluir/reagendar/marcar hábito) em vez
// de texto estático. Diferença vs digest: inclui `id` das tarefas e hábitos, e
// o `todayStr` vem do frontend (fuso do utilizador), não do servidor.
interface DailyBriefingData {
  todayStr: string;
  dueToday: { id: string; title: string; priority: string }[];
  overdue: { id: string; title: string; priority: string; dueDate: string }[];
  habitsAtRisk: { id: string; title: string; streak: number }[];
}

async function buildDailyBriefing(userId: string, todayStr: string): Promise<DailyBriefingData | null> {
  if (!supabaseAdmin) return null;

  const [{ data: tasks }, { data: habits }, { data: todayEntries }] = await Promise.all([
    supabaseAdmin.from('tasks').select('id, title, status, due_date, priority').eq('user_id', userId),
    supabaseAdmin.from('habits').select('id, name, streak, frequency').eq('user_id', userId).eq('frequency', 'daily'),
    supabaseAdmin.from('habit_entries').select('habit_id').eq('user_id', userId).eq('entry_date', todayStr),
  ]);

  const doneToday = new Set((todayEntries || []).map(e => e.habit_id));
  const dueDateOf = (t: { due_date: string | null }) => (t.due_date || '').slice(0, 10);
  const dueToday = (tasks || [])
    .filter(t => t.status !== 'completed' && dueDateOf(t) === todayStr)
    .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium' }));
  const overdue = (tasks || [])
    .filter(t => t.status !== 'completed' && dueDateOf(t) && dueDateOf(t) < todayStr)
    .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium', dueDate: dueDateOf(t) }));
  const habitsAtRisk = (habits || [])
    .filter(h => (h.streak || 0) > 0 && !doneToday.has(h.id))
    .map(h => ({ id: h.id, title: h.name, streak: h.streak || 0 }));

  return { todayStr, dueToday, overdue, habitsAtRisk };
}

// ---------------------------------------------------------------------------
// Fase 12.2 — Motor de Automação no Backend
// ---------------------------------------------------------------------------
// Antes disto: o motor rodava apenas no cliente (useEffect no App.tsx).
// Consequência: as regras só eram avaliadas quando a app estava aberta.
// Agora o motor corre no mesmo scheduler do digest diário, uma vez por dia
// por utilizador com regras ativas. A idempotência usa automation_runs
// (UNIQUE rule_id, task_id, run_date) em vez de parsing de activity_log.

interface AutomationRuleRow {
  id: string;
  user_id: string;
  name: string;
  enabled: boolean;
  trigger_type: string;
  trigger_days: number;
  action_type: string;
  action_value: string | null;
}

const PRIORITY_ORDER = ['low', 'medium', 'high', 'critical'];

async function runAutomationForUser(userId: string, todayStr: string): Promise<{ applied: number; details: string[] }> {
  if (!supabaseAdmin) return { applied: 0, details: [] };

  // 1. Buscar regras ativas
  const { data: rules } = await supabaseAdmin
    .from('automation_rules')
    .select('*')
    .eq('user_id', userId)
    .eq('enabled', true);

  if (!rules || rules.length === 0) return { applied: 0, details: [] };

  // 2. Buscar tarefas não concluídas
  const { data: tasks } = await supabaseAdmin
    .from('tasks')
    .select('id, title, status, due_date, priority, created_at')
    .eq('user_id', userId)
    .neq('status', 'completed');

  if (!tasks || tasks.length === 0) return { applied: 0, details: [] };

  let applied = 0;
  const details: string[] = [];

  for (const rule of rules as AutomationRuleRow[]) {
    const triggerType = rule.trigger_type || 'overdue';

    for (const task of tasks) {
      // Verificar elegibilidade do gatilho
      let eligible = false;
      if (triggerType === 'overdue') {
        if (task.due_date && task.due_date < todayStr) {
          const daysOverdue = Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date(task.due_date + 'T12:00:00').getTime()) / 86400000
          );
          eligible = daysOverdue >= rule.trigger_days;
        }
      } else if (triggerType === 'stale_in_progress') {
        if (task.status === 'in_progress' && task.created_at) {
          const createdDate = task.created_at.slice(0, 10);
          const daysSince = Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date(createdDate + 'T12:00:00').getTime()) / 86400000
          );
          eligible = daysSince >= rule.trigger_days;
        }
      }

      if (!eligible) continue;

      // 3. Verificar idempotência via automation_runs
      const { data: existingRun } = await supabaseAdmin
        .from('automation_runs')
        .select('id')
        .eq('rule_id', rule.id)
        .eq('task_id', task.id)
        .eq('run_date', todayStr)
        .maybeSingle();

      if (existingRun) continue; // já foi aplicada hoje

      // 4. Calcular mutação
      let mutation: Record<string, unknown> | null = null;
      let logAction = 'status_changed';
      let logDetails = '';

      if (rule.action_type === 'raise_priority') {
        const currentIdx = PRIORITY_ORDER.indexOf(task.priority);
        if (currentIdx >= PRIORITY_ORDER.length - 1) continue;
        const nextPriority = PRIORITY_ORDER[currentIdx + 1];
        mutation = { priority: nextPriority };
        logDetails = `automação "${rule.name}": prioridade ${task.priority} → ${nextPriority}`;
      } else if (rule.action_type === 'set_status' && rule.action_value && rule.action_value !== task.status) {
        mutation = { status: rule.action_value };
        logDetails = `automação "${rule.name}": status ${task.status} → ${rule.action_value}`;
      } else if (rule.action_type === 'reschedule') {
        const newDate = new Date(todayStr + 'T12:00:00');
        newDate.setDate(newDate.getDate() + rule.trigger_days);
        const newDateStr = newDate.toISOString().slice(0, 10);
        if (task.due_date === newDateStr) continue;
        mutation = { due_date: newDateStr };
        logAction = 'rescheduled';
        logDetails = `automação "${rule.name}": reagendada ${task.due_date} → ${newDateStr}`;
      }

      if (!mutation) continue;

      // 5. Registrar em automation_runs (idempotência real)
      const { error: runError } = await supabaseAdmin
        .from('automation_runs')
        .insert({ rule_id: rule.id, task_id: task.id, run_date: todayStr });

      if (runError) continue; // conflito ou erro — não aplica

      // 6. Aplicar mutação na tarefa
      const { error: updateError } = await supabaseAdmin
        .from('tasks')
        .update(mutation)
        .eq('id', task.id);

      if (updateError) {
        console.error(`[automation] Falha ao aplicar regra "${rule.name}" na tarefa "${task.title}":`, updateError);
        continue;
      }

      // 7. Registar no activity_log
      await supabaseAdmin.from('activity_log').insert({
        user_id: userId,
        entity_type: 'task',
        entity_id: task.id,
        entity_title: task.title,
        action: logAction,
        details: logDetails,
      });

      applied++;
      details.push(`${task.title}: ${logDetails}`);
    }
  }

  return { applied, details };
}

async function runAutomationCycle(): Promise<void> {
  if (!supabaseAdmin) return;

  const currentUtcHour = new Date().getUTCHours();
  if (currentUtcHour !== DIGEST_HOUR_UTC) return;

  const todayStr = new Date().toISOString().slice(0, 10);

  // Buscar todos os utilizadores com regras ativas
  const { data: activeUsers } = await supabaseAdmin
    .from('automation_rules')
    .select('user_id')
    .eq('enabled', true);

  if (!activeUsers || activeUsers.length === 0) return;

  const uniqueUsers = [...new Set(activeUsers.map(r => r.user_id))];
  let totalApplied = 0;

  for (const userId of uniqueUsers) {
    try {
      const { applied } = await runAutomationForUser(userId, todayStr);
      totalApplied += applied;
    } catch (e) {
      console.error(`[automation] Falha ao processar regras do utilizador ${userId}:`, e);
    }
  }

  if (totalApplied > 0) {
    console.log(`[automation] Ciclo concluído: ${totalApplied} mutações aplicadas em ${uniqueUsers.length} utilizadores.`);
  }
}

async function runDigestCycle(): Promise<void> {
  if (!supabaseAdmin) return;

  const currentUtcHour = new Date().getUTCHours();
  if (currentUtcHour !== DIGEST_HOUR_UTC) return;

  const todayStr = new Date().toISOString().slice(0, 10);

  const { data: prefs, error } = await supabaseAdmin
    .from('notification_preferences')
    .select('user_id, email, email_enabled, daily_digest, streak_risk_alert')
    .eq('email_enabled', true)
    .eq('daily_digest', true)
    .not('email', 'is', null);

  if (error) {
    console.error('[notifications] Falha ao buscar notification_preferences:', error);
    return;
  }

  for (const pref of (prefs || []) as NotificationPrefRow[]) {
    if (!pref.email) continue;
    try {
      if (await alreadySentToday(pref.user_id, 'daily_digest', todayStr)) continue;

      const digest = await buildDigestForUser(pref.user_id, todayStr);
      if (!digest) continue;

      const sent = await sendEmail(pref.email, digest.subject, digest.html);
      if (sent) await markSent(pref.user_id, 'daily_digest', todayStr);
    } catch (e) {
      console.error(`[notifications] Falha ao processar digest do usuário ${pref.user_id}:`, e);
    }
  }
}

function startNotificationScheduler(): void {
  if (!supabaseAdmin) {
    console.warn('[notifications] SUPABASE_SERVICE_ROLE_KEY não configurada — scheduler de notificações desativado.');
    return;
  }
  // Checa a cada 30 minutos se está na janela horária configurada (DIGEST_HOUR_UTC).
  // notification_log e automation_runs garantem que, mesmo rodando várias vezes
  // dentro da mesma hora, o digest e as regras de automação só são aplicados
  // uma vez por dia por utilizador.
  setInterval(() => {
    // Executa automação ANTES do digest, para que as mudanças (prioridades,
    // reagendamentos) sejam incluídas no email que o utilizador recebe a seguir.
    runAutomationCycle().catch(e => console.error('[automation] Erro no ciclo de automação:', e));
    runDigestCycle().catch(e => console.error('[notifications] Erro no ciclo de digest:', e));
  }, 30 * 60 * 1000);
  console.log(`[scheduler] Automação + Digest diário ativos (janela: ${DIGEST_HOUR_UTC}h UTC).`);
}

// ---------------------------------------------------------------------------
// Fase 6.3 — Briefing diário proativo (dentro do produto)
// ---------------------------------------------------------------------------
// Exposição do cálculo determinístico do digest (que até aqui só saía por
// email) como leitura no app + um "toque humano" opcional via IA. O card do
// Dashboard mostra tarefas de hoje/atrasadas/hábitos em risco com ações
// confirmáveis, e o botão de resumo do NEXO gera uma mensagem pessoal.

app.get('/api/digest/today', calendarLimiter, async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: 'Servidor sem acesso à base de dados.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  // O frontend envia a data local do utilizador (todayLocalStr) para o fuso
  // bater com o resto do app; sem ela, usa a data do servidor (UTC).
  const todayParam = (req.query.todayStr as string | undefined) || '';
  const todayStr = /^\d{4}-\d{2}-\d{2}$/.test(todayParam)
    ? todayParam
    : new Date().toISOString().slice(0, 10);

  try {
    const briefing = await buildDailyBriefing(userId, todayStr);
    if (!briefing) {
      return res.status(500).json({ error: 'Não foi possível obter o briefing.' });
    }
    res.json(briefing);
  } catch (error) {
    console.error('[digest/today] Erro ao obter briefing:', error);
    res.status(500).json({ error: 'Erro ao obter o briefing.' });
  }
});

app.post('/api/digest/today/ai-touch', aiLimiter, async (req, res) => {
  const { userApiKey, userProvider, userModel, briefing } = req.body as {
    userApiKey?: string;
    userProvider?: string;
    userModel?: string;
    briefing?: DailyBriefingData;
  };

  // O briefing pode vir já calculado do frontend (modo offline/dev, onde não
  // existe sessão Supabase válida para o token de desenvolvimento). Quando não
  // vem, cai no caminho autenticado que monta o briefing a partir da base.
  const clientBriefing = briefing && typeof briefing.todayStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(briefing.todayStr)
    ? {
      todayStr: briefing.todayStr,
      dueToday: Array.isArray(briefing.dueToday) ? briefing.dueToday.slice(0, 50) : [],
      overdue: Array.isArray(briefing.overdue) ? briefing.overdue.slice(0, 50) : [],
      habitsAtRisk: Array.isArray(briefing.habitsAtRisk) ? briefing.habitsAtRisk.slice(0, 50) : [],
    }
    : null;

  try {
    let briefingData: DailyBriefingData | null = clientBriefing;
    if (!briefingData) {
      if (!supabaseAdmin) {
        return res.status(501).json({ error: 'Servidor sem acesso à base de dados.' });
      }
      const userId = await getAuthenticatedUserId(req);
      if (!userId) {
        return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      }
      briefingData = await buildDailyBriefing(userId, new Date().toISOString().slice(0, 10));
      if (!briefingData) {
        return res.status(500).json({ error: 'Não foi possível obter o briefing.' });
      }
    }

    const todayStr = briefingData.todayStr;
    const dueTodayStr = briefingData.dueToday.map(t => `- "${t.title}" [prioridade: ${t.priority}]`).join('\n') || 'nenhuma';
    const overdueStr = briefingData.overdue.map(t => `- "${t.title}" (atrasada ${t.dueDate})`).join('\n') || 'nenhuma';
    const atRiskStr = briefingData.habitsAtRisk.map(h => `- "${h.title}" (sequência de ${h.streak} dias)`).join('\n') || 'nenhum';

    const prompt = `Hoje é ${todayStr}. Dados do dia do usuário:

TAREFAS PARA HOJE:
${dueTodayStr}

TAREFAS ATRASADAS:
${overdueStr}

HÁBITOS EM RISCO DE QUEBRAR A SEQUÊNCIA:
${atRiskStr}

Escreva uma saudação curta e calorosa (2-4 frases, português brasileiro) que ajude o usuário a priorizar o dia. Se houver atrasadas, sugira lidar com elas primeiro; se houver hábitos em risco, dê um empurrão motivacional. Não invente dados que não estão listados. Se fizer sentido sugerir UMA tarefa nova e concreta que ele poderia criar agora, termine com uma linha exata: [[SUGERIR_TAREFA titulo="..." prioridade="low|medium|high|critical" categoria="Trabalho|Pessoal|Saúde|Finanças|Estudos"]]`;

    const systemPrompt = 'Você é o "NEXO AI", assistente pessoal de produtividade. Responda em português brasileiro, caloroso e prático. Se incluir o marcador de sugestão de tarefa, deve ser a ÚLTIMA linha e nada depois dela.';

    const result = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const { reply, suggestedTask } = extractSuggestedTask(result.text);

    res.json({ message: reply, suggestedTask, provider: result.provider });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[digest/today/ai-touch] Erro:', error);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------

async function startServer() {
  // Guarda de API: qualquer /api/* não correspondido devolve JSON 404 e NUNCA
  // o index.html do SPA (que provocaria "Unexpected token '<'... is not valid JSON"
  // no frontend quando a rota de API não é servida por este Express).
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  // Rede segura como última barreira: rejeições que escapem a um handler async
  // (Express 4 não as reencaminha sozinho para o middleware de erro) deixariam
  // o pedido preso e poluiriam o log. Este handler devolve sempre JSON 5xx e o
  // processo continua a servir — nunca uma página HTML de erro do Express.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server] Erro não tratado numa rota:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  // Garantia global contra interrupção do processo: qualquer promessa rejeitada
  // sem handler (ex.: rede a falhar no meio de uma chamada ao Supabase/Google)
  // é registada em vez de matar o servidor.
  process.on('unhandledRejection', (reason) => {
    console.error('[server] UnhandledRejection (rede/Supabase/Google?):', reason);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  startNotificationScheduler();

  app.listen(Number(PORT), '127.0.0.1', () => {
    console.log(`[FULL-STACK] Express server running on http://localhost:${PORT}`);
  });
}

startServer();