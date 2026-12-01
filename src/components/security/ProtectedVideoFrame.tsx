import React, { memo, useMemo } from 'react';
import { parseVideoEmbedUrl } from '../../utils/videoEmbed';
import { DynamicWatermark } from './DynamicWatermark';

interface ProtectedVideoFrameProps {
  videoId: string;
  videoUrl: string;
  title: string;
  studentName?: string;
  studentPhone?: string;
  showWatermark?: boolean;
  onEnded?: () => void;
}

/**
 * Hardened Anti-Download & Anti-Share Embedded Video Player
 * - Direct video: enforces controlsList="nodownload noplaybackrate", disablePictureInPicture, disableRemotePlayback, blocks contextmenu
 * - Embedded iframe (YouTube / Google Drive / Vimeo): overlays a transparent protective shield over the top bar / upper corners
 *   to block external link opening, Share buttons, Watch Later, and Google Drive pop-out icons while keeping Play & Scrubber intact
 * - Renders an internal moving DynamicWatermark for student accounts so protection persists inside the video frame
 */
export const ProtectedVideoFrame: React.FC<ProtectedVideoFrameProps> = memo(
  ({
    videoId,
    videoUrl,
    title,
    studentName,
    studentPhone,
    showWatermark = false,
    onEnded,
  }) => {
    const parsed = useMemo(() => parseVideoEmbedUrl(videoUrl), [videoUrl]);

    if (parsed.kind === 'invalid') {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#081315] p-6 text-center text-xs sm:text-sm font-bold text-slate-300">
          رابط الفيديو غير صالح أو غير مكتمل.
        </div>
      );
    }

    return (
      <div
        className="relative h-full w-full bg-black select-none overflow-hidden"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        {parsed.kind === 'direct' ? (
          <video
            key={videoId}
            src={parsed.embedUrl}
            controls
            playsInline
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            disableRemotePlayback
            onContextMenu={(e) => e.preventDefault()}
            onEnded={onEnded}
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <>
            <iframe
              key={videoId}
              src={parsed.embedUrl}
              title={title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
            {/* Transparent protective overlay over top bar & upper corners (blocks Share, Watch Later, Title link & Google Drive Pop-out icon) */}
            <div
              aria-hidden="true"
              onContextMenu={(e) => e.preventDefault()}
              className="absolute top-0 left-0 right-0 h-14 z-20 bg-transparent"
            />
          </>
        )}

        {showWatermark && studentName && studentPhone && (
          <DynamicWatermark
            studentName={studentName}
            studentPhone={studentPhone}
            variant="dark"
          />
        )}
      </div>
    );
  }
);

ProtectedVideoFrame.displayName = 'ProtectedVideoFrame';
