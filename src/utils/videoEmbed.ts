export interface ParsedVideoInfo {
  platform: 'youtube' | 'facebook' | 'direct' | 'iframe';
  embedUrl: string;
  originalUrl: string;
  isVertical: boolean;
}

/**
 * Parses YouTube, Facebook, or direct video links into an embeddable player configuration.
 */
export function parseVideoUrl(rawUrl?: string | null): ParsedVideoInfo | null {
  if (!rawUrl || !rawUrl.trim()) return null;

  let trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  // Direct video file check
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return {
      platform: 'direct',
      embedUrl: trimmed,
      originalUrl: trimmed,
      isVertical: false,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    // 1. YouTube & youtu.be handling
    if (
      host.includes('youtube.com') ||
      host.includes('youtu.be') ||
      host.includes('youtube-nocookie.com')
    ) {
      let videoId = '';
      let isVertical = false;

      if (host.includes('youtu.be')) {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (parsed.pathname.includes('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
        isVertical = true;
      } else if (parsed.pathname.includes('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else if (parsed.pathname.includes('/live/')) {
        videoId = parsed.pathname.split('/live/')[1]?.split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }

      if (videoId) {
        return {
          platform: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`,
          originalUrl: trimmed,
          isVertical,
        };
      }
    }

    // 2. Facebook & fb.watch handling
    if (
      host.includes('facebook.com') ||
      host.includes('fb.watch') ||
      host.includes('fb.com')
    ) {
      const isVertical =
        parsed.pathname.includes('/reel/') || parsed.pathname.includes('/share/r/');

      if (parsed.pathname.includes('/plugins/video.php')) {
        const pluginUrl = new URL(trimmed);
        pluginUrl.searchParams.set('autoplay', '1');
        pluginUrl.searchParams.set('show_text', 'false');
        return {
          platform: 'facebook',
          embedUrl: pluginUrl.toString(),
          originalUrl: trimmed,
          isVertical,
        };
      }

      const embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        trimmed
      )}&show_text=false&autoplay=1&width=720`;

      return {
        platform: 'facebook',
        embedUrl,
        originalUrl: trimmed,
        isVertical,
      };
    }

    // 3. Fallback generic embeddable URL
    return {
      platform: 'iframe',
      embedUrl: trimmed,
      originalUrl: trimmed,
      isVertical: false,
    };
  } catch {
    return null;
  }
}
