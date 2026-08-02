/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 7 — Formato de resposta premium: nunca expor marcadores internos brutos
 * (ex.: `[[REAGENDAR_LOTE ...]]`) ao utilizador.
 *
 * O servidor já remove os marcadores na extração estruturada (`server.ts`),
 * mas isto é defesa em profundidade no frontend: limpa qualquer `[[...]]`
 * residual no texto exibido, copiado ou exportado — inclusive em mensagens
 * antigas já persistidas que tenham ficado com o marcador cru no banco.
 */
export function stripActionMarkers(text: string): string {
  return text
    .replace(/\[\[[^\]]*\]\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Fase 7 — texto limpo para COPIAR/EXPORTAR (não para renderização).
 *
 * O `stripActionMarkers` roda ANTES do `ReactMarkdown` na renderização, então
 * ele não pode remover marcações markdown (quebraria o bold/itálico na tela).
 * Já numa cópia/exportação queremos texto plano legível: remove marcadores
 * brutos de ação, negrito/realce pareados e código inline, e normaliza títulos.
 */
export function stripMarkdownForPlainText(text: string): string {
  return stripActionMarkers(text)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
