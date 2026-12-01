import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';
import { AlertTriangle, RefreshCw, Wifi } from 'lucide-react';
import {
  buildZegoRoomId,
  buildZegoUserId,
  buildZegoUserName,
  ZEGO_CONFIG,
} from '../../services/livekit';

export interface ZegoLiveRoomProps {
  /** Active Firestore live session ID — mapped strictly to `AnsamRoom_${cleanSessionId}` */
  sessionId: string;
  /** 'admin' = Host (teacher), 'student' = Audience (student) */
  role: 'admin' | 'student';
  /** Unique user identifier (Firebase Auth uid or persistent fallback) */
  userId?: string;
  /** Real display name of the teacher or student */
  userName?: string;
}

export const ZegoLiveRoom: React.FC<ZegoLiveRoomProps> = memo(
  ({ sessionId, role, userId, userName }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const fallbackSessionUserIdRef = useRef<string>(buildZegoUserId(undefined));
    const [reloadNonce, setReloadNonce] = useState(0);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const cleanRoomID = useMemo(() => buildZegoRoomId(sessionId), [sessionId]);

    const cleanUserID = useMemo(() => {
      if (userId && userId.trim()) {
        return buildZegoUserId(userId);
      }
      return fallbackSessionUserIdRef.current;
    }, [userId]);

    const cleanUserName = useMemo(
      () =>
        buildZegoUserName(
          userName || (role === 'admin' ? 'الأستاذة أنسام الشريفي' : 'مشارك')
        ),
      [userName, role]
    );

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let zpInstance: ZegoUIKitPrebuilt | null = null;
      setErrorMessage(null);
      container.innerHTML = '';

      try {
        const serverSecret = ZEGO_CONFIG.serverSecret.trim();
        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
          ZEGO_CONFIG.appID,
          serverSecret,
          cleanRoomID,
          cleanUserID,
          cleanUserName
        );

        zpInstance = ZegoUIKitPrebuilt.create(kitToken);

        const isHost = role === 'admin';
        const zegoRole = isHost ? ZegoUIKitPrebuilt.Host : ZegoUIKitPrebuilt.Audience;

        zpInstance.joinRoom({
          container,
          scenario: {
            mode: ZegoUIKitPrebuilt.LiveStreaming,
            config: {
              role: zegoRole,
              liveStreamingMode: ZegoUIKitPrebuilt.LiveStreamingMode.RealTimeLive,
            },
          },
          // Skip pre-join & leaving screens so users enter directly
          showPreJoinView: false,
          showLeavingView: false,
          showLeaveRoomConfirmDialog: false,
          // Disable ZEGOCLOUD's built-in text chat so only Firestore Arabic chat is used
          showTextChat: false,
          lowerLeftNotification: {
            showUserJoinAndLeave: isHost,
            showTextChat: false,
          },
          // Camera & Mic defaults by role
          turnOnCameraWhenJoining: isHost,
          turnOnMicrophoneWhenJoining: isHost,
          useFrontFacingCamera: true,
          // Host controls: camera toggle + flip via settings, mic, screen sharing, Co-Host approvals & remote mute
          // Audience controls: muted & camera off by default, Co-Host request button only
          showMyCameraToggleButton: isHost,
          showMyMicrophoneToggleButton: true,
          showAudioVideoSettingsButton: isHost,
          showScreenSharingButton: isHost,
          showUserList: isHost,
          showInviteToCohostButton: isHost,
          showRemoveCohostButton: isHost,
          showRequestToCohostButton: !isHost,
          showTurnOffRemoteMicrophoneButton: isHost,
          showTurnOffRemoteCameraButton: isHost,
          showRemoveUserButton: isHost,
          showRoomDetailsButton: false,
          showRoomTimer: isHost,
          showLayoutButton: isHost,
          showOnlyAudioUser: true,
          showNonVideoUser: false,
          startLiveButtonText: 'بدء البث المباشر',
          liveNotStartedTextForAudience: 'بانتظار بدء بث الأستاذة أنسام الشريفي...',
        });
      } catch (err) {
        const detail = err instanceof Error ? err.message : '';
        setErrorMessage(
          detail
            ? `تعذر الاتصال بقاعة البث المباشر (ZEGOCLOUD): ${detail}`
            : 'تعذر تهيئة قاعة البث المباشر. يرجى التأكد من السماح بصلاحيات الكاميرا والمايك والمحاولة مجدداً.'
        );
      }

      return () => {
        if (zpInstance) {
          try {
            zpInstance.destroy();
          } catch {
            // Safely ignore cleanup error if room was already torn down
          }
          zpInstance = null;
        }
        container.innerHTML = '';
      };
    }, [cleanRoomID, cleanUserID, cleanUserName, role, reloadNonce]);

    return (
      <div className="relative w-full h-full flex flex-col bg-[#0d1f22] text-white">
        {/* Compact Connection Info Bar */}
        <div className="px-3 py-2 bg-[#132a2e] border-b border-[#d4a373]/20 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Wifi className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="font-bold text-emerald-300 whitespace-nowrap">
              {role === 'admin'
                ? 'بث ZEGOCLOUD المباشر (المضيف · تحكم كامل بالمايك والكاميرا)'
                : 'مشاهدة البث المباشر (ZEGOCLOUD · استماع ومشاهدة)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              dir="ltr"
              className="hidden sm:inline-block rounded-lg bg-[#0d1f22] border border-[#d4a373]/25 px-2 py-0.5 font-mono text-[11px] text-[#d4a373]"
            >
              {cleanRoomID}
            </span>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="min-h-[30px] inline-flex items-center gap-1.5 rounded-lg bg-[#0d1f22] border border-[#d4a373]/25 px-2.5 text-[11px] font-bold text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>إعادة الاتصال</span>
            </button>
          </div>
        </div>

        {/* ZEGOCLOUD Live Room Viewport (dir="ltr" keeps Zego's internal UI layout aligned) */}
        <div className="relative flex-1 min-h-0 w-full bg-[#0d1f22]">
          {errorMessage ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-300">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-rose-200 max-w-md leading-relaxed">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#1f5c59] border border-[#d4a373]/40 px-4 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : (
            <div
              ref={containerRef}
              dir="ltr"
              className="w-full h-full"
            />
          )}
        </div>
      </div>
    );
  }
);

ZegoLiveRoom.displayName = 'ZegoLiveRoom';
