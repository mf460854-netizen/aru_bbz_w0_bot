// Document understanding for AI 2.0 — pulls text out of a replied document so .chat / .readdoc can answer about it.
// pdf-parse and mammoth are optional: if not installed (npm install), clear error instead of a crash.
const MAX_CHARS = 6000;

const fromPdf = async (buffer) => {
  let pdfParse;
  try { pdfParse = require('pdf-parse'); } catch (_) { throw new Error('PDF support needs `npm install pdf-parse`'); }
  const data = await pdfParse(buffer);
  return (data.text || '').trim();
};

const fromDocx = async (buffer) => {
  let mammoth;
  try { mammoth = require('mammoth'); } catch (_) { throw new Error('Word support needs `npm install mammoth`'); }
  const out = await mammoth.extractRawText({ buffer });
  return (out.value || '').trim();
};

const looksText = (mimetype, filename) => /^text\//.test(mimetype || '') || /\.(txt|csv|md|json|log)$/i.test(filename || '');

// (buffer, mimetype, filename) -> plain text, truncated. throws with a clear reason on unsupported files.
const extract = async (buffer, mimetype = '', filename = '') => {
  const name = String(filename || '').toLowerCase();
  let text;
  if (mimetype === 'application/pdf' || name.endsWith('.pdf')) text = await fromPdf(buffer);
  else if (mimetype.includes('wordprocessingml') || name.endsWith('.docx')) text = await fromDocx(buffer);
  else if (looksText(mimetype, name)) text = buffer.toString('utf8');
  else throw new Error('only PDF, DOCX and plain text files are supported right now');
  if (!text || !text.trim()) throw new Error('no readable text found in that file (it may be a scanned / image-only document)');
  return text.trim().slice(0, MAX_CHARS);
};

module.exports = { extract, MAX_CHARS };
