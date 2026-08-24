/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/filters.ts
 * 
 * Filtro de segurança para streaming SSE.
 * Esconde marcadores [[...]] do usuário durante o streaming.
 * 
 * CÓDIGO CRÍTICO: não mexer sem testes específicos de streaming.
 */

/**
 * O systemPrompt do chat instrui a IA a terminar a resposta com uma marcação
 * crua tipo `[[SUGERIR_TAREFA titulo="..." ...]]` ou `[[CRIAR_REVISÃO ...]]`,
 * que o backend sempre removeu antes de mostrar a resposta (extractSuggestedTask/
 * extractCompositeReview). Em streaming isso quebraria: sem esse filtro, o
 * usuário veria a sintaxe da marcação sendo digitada, caractere a caractere,
 * antes dela sumir no fim. Como as marcações só aparecem numa linha própria
 * no FIM da resposta (nunca no meio de uma frase), a regra é simples e segura:
 * assim que "[[" aparece no texto acumulado, para de liberar chunks pro
 * cliente e passa a só reter — o texto retido é processado depois, junto com
 * o fullText completo, no evento "done".
 */
export function createMarkerSafeChunkFilter(
  onSafeChunk: (text: string) => void
): (rawChunk: string) => void {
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
