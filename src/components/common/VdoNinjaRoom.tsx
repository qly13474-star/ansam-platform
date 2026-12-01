import React, { memo, useMemo, useState } from 'react';
import { MonitorPlay, RefreshCw, Video } from 'lucide-react';
import {
  buildVdoHostStreamId,
  buildVdoRoomName,
  buildVdoStudentStreamId,
  VDO_NINJA_BASE_URL,
} from '../../services/livekit';

export interface VdoNinjaRoomProps {
  sessionId: string;
  displayName: string;
  role: 'admin' | 'student';
  /** Student UID for audio-only participation when micAllowed is granted by teacher */
  participantId?: string;
  /** Teacher-controlled Firestore `live_participants/{uid}.micAllowed` flag */
  micAllowed?: boolean;
  /** Optional className for outer wrapper */
  className?: string;
}

export const VdoNinjaRoom: React.FC<VdoNinjaRoomProps> = memo(
  ({
    sessionId,
    displayName,
    role,
    participantId,
    micAllowed = false,
    className = '',
  }) => {
    const isTeacher = role === 'admin';
    const [hostSourceMode, setHostSourceMode] = useState<'camera' | 'screen'>('camera');
    const [reloadNonce, setReloadNonce] = useState(0);

    const roomName = useMemo(() => buildVdoRoomName(sessionId), [sessionId]);
    const hostStreamId = useMemo(() => buildVdoHostStreamId(sessionId), [sessionId]);
    const studentStreamId = useMemo(
      () => buildVdoStudentStreamId(participantId),
      [participantId]
    );

    const mainIframeUrl = useMemo(() => {
      const encodedLabel = encodeURIComponent(
        displayName || (isTeacher ? 'الأستاذة أنسام الشريفي' : 'طالبة')
      );

      if (isTeacher) {
        const screenParam = hostSourceMode === 'screen' ? '&screenshare' : '';
        return `${VDO_NINJA_BASE_URL}?push=${encodeURIComponent(hostStreamId)}&room=${encodeURIComponent(roomName)}&director&autostart&cleanoutput${screenParam}&label=${encodedLabel}`;
      }

      // Student view-only stream: listens & watches teacher immediately with zero mic/camera prompt
      return `${VDO_NINJA_BASE_URL}?view=${encodeURIComponent(hostStreamId)}&room=${encodeURIComponent(roomName)}&autoplay&cleanoutput&label=${encodedLabel}`;
    }, [isTeacher, hostStreamId, roomName, hostSourceMode, displayName]);

    // Dedicated audio-only VDO.Ninja stream mounted ONLY while teacher grants `micAllowed: true`
    const studentAudioPushUrl = useMemo(() => {
      if (isTeacher || !micAllowed) return '';
      const encodedLabel = encodeURIComponent(displayName || 'طالبة');
      return `${VDO_NINJA_BASE_URL}?push=${encodeURIComponent(studentStreamId)}&room=${encodeURIComponent(roomName)}&novideo&autostart&cleanoutput&label=${encodedLabel}`;
    }, [isTeacher, micAllowed, studentStreamId, roomName, displayName]);

    return (
      <div className={`relative w-full h-full flex flex-col bg-[#0d1f22] overflow-hidden ${className}`}>
        {/* Teacher Quick Broadcast Source Bar (Camera+Mic / Screen Share / Reload) */}
        {isTeacher && (
          <div className="px-3 py-2 bg-[#132a2e] border-b border-[#d4a373]/20 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHostSourceMode('camera')}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                  hostSourceMode === 'camera'
                    ? 'bg-[#1f5c59] text-white border border-[#d4a373]/45'
                    : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/20 hover:text-white'
                }`}
              >
                <Video className="h-3.5 w-3.5 text-[#d4a373]" />
                <span>بث الكاميرا والمايك</span>
              </button>

              <button
                type="button"
                onClick={() => setHostSourceMode('screen')}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                  hostSourceMode === 'screen'
                    ? 'bg-[#1f5c59] text-white border border-[#d4a373]/45'
                    : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/20 hover:text-white'
                }`}
              >
                <MonitorPlay className="h-3.5 w-3.5 text-[#d4a373]" />
                <span>مشاركة الشاشة والصوت</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-[#0d1f22] border border-[#d4a373]/25 px-3 text-[11px] font-bold text-slate-200 hover:border-[#d4a373]/60 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#d4a373]" />
              <span>تحديث البث</span>
            </button>
          </div>
        )}

        {/* Student Reload Helper Button (Floating Corner) */}
        {!isTeacher && (
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="إعادة تحميل البث المباشر"
            className="absolute top-3 left-3 z-20 min-h-[34px] inline-flex items-center gap-1.5 rounded-xl bg-[#0d1f22]/90 border border-[#d4a373]/30 px-3 text-[11px] font-bold text-slate-100 hover:border-[#d4a373]/60 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#d4a373]" />
            <span>تحديث الصورة والصوت</span>
          </button>
        )}

        {/* Main VDO.Ninja Live Broadcast Iframe (Unlimited Free WebRTC, Zero Login) */}
        <iframe
          key={`${role}-${roomName}-${hostSourceMode}-${reloadNonce}`}
          src={mainIframeUrl}
          title={isTeacher ? `بث الأستاذة المباشر ${roomName}` : `مشاهدة البث المباشر ${roomName}`}
          allow={
            isTeacher
              ? 'camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; picture-in-picture'
              : 'autoplay; fullscreen; picture-in-picture'
          }
          allowFullScreen
          className="w-full flex-1 min-h-[320px] sm:min-h-[420px] border-0 bg-[#0d1f22]"
        />

        {/* Student Audio-Only Participation Iframe (Mounted ONLY when teacher grants micAllowed via Firestore) */}
        {!isTeacher && micAllowed && studentAudioPushUrl && (
          <iframe
            key={`student-mic-${roomName}-${studentStreamId}`}
            src={studentAudioPushUrl}
            title="مايك الطالبة المباشر"
            allow="microphone; autoplay"
            className="w-0 h-0 border-0 opacity-0 pointer-events-none absolute"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }
);

VdoNinjaRoom.displayName = 'VdoNinjaRoom';
