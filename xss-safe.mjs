// Helpers for values that cross from untrusted Firestore data into HTML contexts.
export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

const RASTER_MIMES = /^(?:jpeg|jpg|png|gif|webp|bmp|avif|tiff?|x-icon|vnd\.microsoft\.icon|heic|heif)$/i;
const RASTER_EXTENSIONS = /\.(?:jpe?g|png|gif|webp|bmp|avif|tiff?|ico|heic|heif)$/i;
const BASE64 = /^(?:[a-z0-9+/]{4})*(?:[a-z0-9+/]{2}==|[a-z0-9+/]{3}=)?$/i;

// Existing uploads use FileReader data URLs; some legacy records may also
// point at HTTPS raster files. Never allow SVG, script/data HTML, or other
// active schemes into an image src. HTTPS URLs must identify a raster file.
export function safeImageSrc(value) {
  if (typeof value !== 'string' || value.length === 0 || value !== value.trim()) return '';
  const dataMatch = /^data:image\/([a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i.exec(value);
  if (dataMatch) {
    const mime = dataMatch[1].toLowerCase();
    const payload = dataMatch[2];
    if (RASTER_MIMES.test(mime) && BASE64.test(payload)) return value;
    return '';
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return '';
    let path = url.pathname;
    try { path = decodeURIComponent(path); } catch { return ''; }
    return RASTER_EXTENSIONS.test(path) ? value : '';
  } catch {
    return '';
  }
}
