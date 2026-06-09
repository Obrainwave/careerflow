import { useEffect, useRef, useState } from 'react';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';

export function useProctoring(applicationId: number, attemptId: number, attempt: any) {
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [proctoringActive, setProctoringActive] = useState(false);
  const [isCameraCovered, setIsCameraCovered] = useState(false);

  const isCoveredRef     = useRef(false);
  const videoRef         = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunkIndexRef    = useRef(0);
  const streamRef        = useRef<MediaStream | null>(null);
  const intervalsRef     = useRef<NodeJS.Timeout[]>([]);
  // stoppedRef: when true, all mid-session uploads/events are silently dropped.
  // It is set to true ONLY after the final chunk has been flushed on stop.
  const stoppedRef       = useRef(false);

  const mode     = attempt?.proctoring_settings?.mode ?? attempt?.assessment?.proctoring_mode;
  const settings = attempt?.proctoring_settings || { snapshot_interval: 30, video_chunk_interval: 10 };

  // Whether ANY proctoring is configured (tab monitoring piggybacks on this)
  const proctoringEnabled   = mode && mode !== 'disabled';
  const hasCameraProctoring = mode === 'snapshot' || mode === 'video';
  const hasTabMonitoring    = proctoringEnabled || attempt?.assessment?.tab_monitoring || attempt?.proctoring_settings?.tab_monitoring;

  // ─── Exposed stop function — page calls this synchronously on submit ────
  const stopProctoring = () => {
    // Clear intervals immediately so no new snapshots/brightness checks run
    intervalsRef.current.forEach(clearInterval);
    intervalsRef.current = [];

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
      if (videoRef.current.parentNode) videoRef.current.parentNode.removeChild(videoRef.current);
      videoRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      // onstop will upload the final buffered chunk THEN set stoppedRef = true.
      // Do NOT set stoppedRef = true here before stop() — that would cause
      // the ondataavailable handler to drop the last chunk.
      recorder.stop();
    } else {
      // No recorder running — safe to stop the stream and mark done immediately
      stoppedRef.current = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    }

    setProctoringActive(false);
  };

  // ─── Effect 1: Camera / snapshot / video ───────────────────────────────
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') {
      setPermissionsGranted(true);
      return;
    }
    if (!proctoringEnabled && !hasTabMonitoring) {
      setPermissionsGranted(true);
      return;
    }

    stoppedRef.current = false;

    const initProctoring = async () => {
      try {
        if (!hasCameraProctoring) {
          setPermissionsGranted(true);
          setProctoringActive(true);
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: mode === 'video',
        });

        if (stoppedRef.current) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        streamRef.current = stream;
        setPermissionsGranted(true);
        setProctoringActive(true);
        intervalsRef.current = [];

        const video = document.createElement('video');
        video.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
        document.body.appendChild(video);
        video.srcObject = stream;
        video.muted = true;
        video.onloadedmetadata = () => video.play();
        videoRef.current = video;

        intervalsRef.current.push(setInterval(() => checkBrightness(video), 2000));

        if (mode === 'snapshot') {
          intervalsRef.current.push(
            setInterval(() => captureSnapshot(video), settings.snapshot_interval * 1000)
          );
        } else if (mode === 'video') {
          startVideoRecorder(stream);
        }
      } catch (err) {
        toast.error('Camera/Microphone permission is required for this assessment.');
        console.error('Proctoring Error:', err);
      }
    };

    initProctoring();

    return () => stopProctoring();
  }, [attempt?.status, mode]);

  // ─── Start (or restart) the MediaRecorder ──────────────────────────────
  const startVideoRecorder = (stream: MediaStream) => {
    // Check if we have an audio track
    const hasAudio = stream.getAudioTracks().length > 0;
    
    // Pick the best supported mimeType
    let mimeType = 'video/webm';
    if (hasAudio) {
      mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';
    } else {
      mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';
    }

    const chunkInterval = (settings.video_chunk_interval ?? 10) * 1000;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType });
    } catch {
      // Fallback: let browser pick the mimeType
      recorder = new MediaRecorder(stream);
    }

    mediaRecorderRef.current = recorder;

    // ondataavailable fires on every timeslice — upload each chunk individually
    recorder.ondataavailable = (e: BlobEvent) => {
      if (!e.data || e.data.size === 0) return;
      // Guard: if stoppedRef is already true this came from a final stop() flush
      // that arrived AFTER we already cleaned up — discard it.
      if (stoppedRef.current) return;
      uploadVideoChunk(e.data, chunkIndexRef.current++);
    };

    // onstop fires AFTER the final ondataavailable (the recorder already flushed
    // the last chunk). Now it is safe to stop the stream and mark everything done.
    recorder.onstop = () => {
      stoppedRef.current = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };

    // onerror: MediaRecorder silently died — log it (dev) and attempt a restart
    recorder.onerror = (event: Event) => {
      console.error('MediaRecorder error:', event);
      if (!stoppedRef.current && streamRef.current) {
        // Tracks are still live — restart a fresh recorder
        console.warn('MediaRecorder errored, restarting...');
        startVideoRecorder(streamRef.current);
      }
    };

    recorder.start(chunkInterval);
  };

  // ─── Effect 2: Tab switch monitoring ───────────────────────────────────
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;
    if (!hasTabMonitoring) return;

    const overlay = document.createElement('div');
    overlay.id = 'tab-warning-overlay';
    overlay.style.cssText = `
      position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.92);
      display:none;flex-direction:column;align-items:center;justify-content:center;
      color:white;font-family:sans-serif;text-align:center;padding:40px;
    `;
    overlay.innerHTML = `
      <div style="font-size:64px;margin-bottom:24px;">⚠️</div>
      <div style="font-size:28px;font-weight:900;color:#f87171;margin-bottom:12px;">Tab Switch Detected!</div>
      <div style="font-size:16px;color:#fca5a5;max-width:480px;line-height:1.6;">
        You have left the exam tab. <strong>This action has been recorded and flagged.</strong>
        Return to the exam tab to continue.
      </div>
    `;
    document.body.appendChild(overlay);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        document.title = '⚠️ Return to Exam!';
        overlay.style.display = 'flex';
        logEvent('tab_switch', { state: 'left_tab' });
      } else {
        document.title = 'CareerFlow Assessment';
        overlay.style.display = 'none';
        toast.error('⚠️ Tab switch recorded! Your employer has been notified.', {
          duration: 8000,
          position: 'top-center',
        });
        logEvent('tab_switch', { state: 'returned_to_tab' });
      }
    };

    const handleBlur  = () => logEvent('window_blur', { state: 'window_lost_focus' });
    const handleFocus = () => logEvent('window_blur', { state: 'window_gained_focus' });

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.title = 'CareerFlow';
      overlay.style.display = 'none';
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [attempt?.status, hasTabMonitoring]);

  // ─── Helpers ────────────────────────────────────────────────────────────

  const captureSnapshot = async (video: HTMLVideoElement) => {
    if (stoppedRef.current) return;   // <-- guard: drop after submission
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob || stoppedRef.current) return;
      const formData = new FormData();
      formData.append('image', blob, 'snapshot.jpg');
      try {
        await candidateApi.uploadSnapshot(applicationId, attemptId, formData);
      } catch { /* silent — never toast during exam */ }
    }, 'image/jpeg', 0.7);
  };

  const checkBrightness = (video: HTMLVideoElement) => {
    if (stoppedRef.current || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, 32, 32);
    const data = ctx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i+1] + data[i+2]) / 3;
    const brightness = sum / (32 * 32);
    const covered = brightness < 15;
    if (covered && !isCoveredRef.current) {
      isCoveredRef.current = true;
      setIsCameraCovered(true);
      logEvent('camera_disconnect', { state: 'darkness_detected', brightness });
    } else if (!covered && isCoveredRef.current) {
      isCoveredRef.current = false;
      setIsCameraCovered(false);
    }
  };

  const uploadVideoChunk = async (blob: Blob, index: number) => {
    if (stoppedRef.current) return;
    const formData = new FormData();
    formData.append('video', blob, `chunk_${index}.webm`);
    formData.append('chunk_index', index.toString());
    try {
      await candidateApi.uploadVideoChunk(applicationId, attemptId, formData);
    } catch { /* silent */ }
  };

  const logEvent = async (eventType: string, metadata: any) => {
    if (stoppedRef.current) return;   // <-- guard: drop after submission
    try {
      await candidateApi.logProctoringEvent(applicationId, attemptId, { event_type: eventType, metadata });
    } catch { /* silent */ }
  };

  return { permissionsGranted, proctoringActive, isCameraCovered, stopProctoring };
}
