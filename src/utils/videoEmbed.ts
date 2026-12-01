export type VideoEmbedKind = 'youtube' | 'gdrive' | 'vimeo' | 'direct' | 'iframe' | 'invalid';

export interface ParsedVideoEmbed {
  kind: VideoEmbedKind;
  embedUrl: string;
  originalUrl: string;
  providerLabel: string;
}

/**
 * Extracts a clean 11-character YouTube video ID from standard watch, youtu.be,
 * shorts, live, or embed URLs (including unlisted YouTube videos).
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        const id = parts[1];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    // Fallback regex for slightly malformed strings
    const match = rawUrl.match(
      /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Extracts Google Drive file ID from share/view/open/uc URLs.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i,
  ];
  for (const regex of patterns) {
    const m = rawUrl.match(regex);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * Extracts Vimeo video ID if a Vimeo link is provided.
 */
export function extractVimeoVideoId(rawUrl: string): string | null {
  const m = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  return m?.[1] ?? null;
}

/**
 * Normalizes any teacher-provided video link (YouTube unlisted, Google Drive,
 * Vimeo, or direct mp4/webm/m3u8 URL) into a safe, clean embedded player config.
 */
export function parseVideoEmbedUrl(rawUrl: string | undefined | null): ParsedVideoEmbed {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return {
      kind: 'invalid',
      embedUrl: '',
      originalUrl: trimmed,
      providerLabel: 'رابط غير صالح',
    };
  }

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&cc_load_policy=0`,
      originalUrl: trimmed,
      providerLabel: 'YouTube',
    };
  }

  const gdriveId = extractGoogleDriveFileId(trimmed);
  if (gdriveId) {
    return {
      kind: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${gdriveId}/preview`,
      originalUrl: trimmed,
      providerLabel: 'Google Drive',
    };
  }

  const vimeoId = extractVimeoVideoId(trimmed);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
      originalUrl: trimmed,
      providerLabel: 'Vimeo',
    };
  }

  if (/\.(mp4|webm|ogg|mov|m3u8)(\?.*)?$/i.test(trimmed)) {
    return {
      kind: 'direct',
      embedUrl: trimmed,
      originalUrl: trimmed,
      providerLabel: 'فيديو مباشر',
    };
  }

  return {
    kind: 'iframe',
    embedUrl: trimmed,
    originalUrl: trimmed,
    providerLabel: 'رابط مدمج',
  };
}
