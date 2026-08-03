/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Dispara o download de um ficheiro de texto (JSON, CSV, etc.) no navegador do utilizador.
 */
export function downloadFile(filename: string, content: string, mimeType: string) {
  const dataUri = `data:${mimeType};charset=utf-8,` + encodeURIComponent(content);
  const linkElement = document.createElement('a');
  linkElement.setAttribute('href', dataUri);
  linkElement.setAttribute('download', filename);
  linkElement.click();
}
