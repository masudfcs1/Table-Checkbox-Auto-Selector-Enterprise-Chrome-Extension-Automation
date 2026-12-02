/**
 * Exports a list of unmatched item IDs as a downloadable TXT or CSV file.
 * Runs completely locally using Blob URLs.
 */
export function exportUnmatchedItems(
  items: string[],
  format: 'txt' | 'csv',
  hostname = 'table'
): void {
  if (items.length === 0) return;

  const safeHost = hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `unmatched-items-${safeHost}-${timestamp}.${format}`;

  let content: string;
  let mimeType: string;

  if (format === 'csv') {
    const escaped = items.map((item) => {
      const needsQuotes = /[",\n\r]/.test(item);
      const val = item.replace(/"/g, '""');
      return needsQuotes ? `"${val}"` : val;
    });
    content = ['Item', ...escaped].join('\n');
    mimeType = 'text/csv;charset=utf-8;';
  } else {
    content = items.join('\n');
    mimeType = 'text/plain;charset=utf-8;';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
