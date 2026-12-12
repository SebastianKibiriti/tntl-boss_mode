import { ArenaChallenge, SessionTelemetryBundle } from '../types/session';
import { formatTimestamp } from './composure';

/**
 * Draws a synchronized monochrome Arena Replay frame on canvas for seeded bundles
 * that do not point to a user-recorded or Beta-uploaded IndexedDB video file.
 * Runs completely camera-free inside Viewer Playback Mode.
 */
export function renderSeedReplayFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  challenge: ArenaChallenge | undefined,
  bundle: SessionTelemetryBundle,
  currentTimeSec: number,
  bgImage: HTMLImageElement | null
): void {
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, width, height);

  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.save();
    ctx.filter = 'grayscale(100%) contrast(118%) brightness(55%)';
    const scale = Math.max(width / bgImage.naturalWidth, height / bgImage.naturalHeight);
    const drawW = bgImage.naturalWidth * scale;
    const drawH = bgImage.naturalHeight * scale;
    const pulseZoom = 1 + Math.sin(currentTimeSec * 2.2) * 0.012;
    ctx.translate(width / 2, height / 2);
    ctx.scale(pulseZoom, pulseZoom);
    ctx.drawImage(bgImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Contrast scrim
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(10,10,10,0.65)');
  grad.addColorStop(0.5, 'rgba(10,10,10,0.25)');
  grad.addColorStop(1, 'rgba(10,10,10,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle biometric framing reticle (no camera active)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  const rx = width * 0.34;
  const ry = height * 0.16;
  const rw = width * 0.32;
  const rh = height * 0.52;
  const corner = 16;

  ctx.beginPath();
  ctx.moveTo(rx, ry + corner);
  ctx.lineTo(rx, ry);
  ctx.lineTo(rx + corner, ry);
  ctx.moveTo(rx + rw - corner, ry);
  ctx.lineTo(rx + rw, ry);
  ctx.lineTo(rx + rw, ry + corner);
  ctx.moveTo(rx, ry + rh - corner);
  ctx.lineTo(rx, ry + rh);
  ctx.lineTo(rx + corner, ry + rh);
  ctx.moveTo(rx + rw - corner, ry + rh);
  ctx.lineTo(rx + rw, ry + rh);
  ctx.lineTo(rx + rw, ry + rh - corner);
  ctx.stroke();

  // Active prompt cue caption at bottom
  const prompts = challenge?.prompts ?? [];
  let activePrompt = prompts[0];
  for (const p of prompts) {
    if (currentTimeSec >= p.timeSec) activePrompt = p;
  }

  // Nearest telemetry sample
  const activeSample =
    bundle.samples.reduce((prev, curr) =>
      Math.abs(curr.timeSec - currentTimeSec) < Math.abs(prev.timeSec - currentTimeSec)
        ? curr
        : prev
    ) ?? bundle.samples[0];

  // Top-left replay marker
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(
    `SAVED BUNDLE REPLAY · ${formatTimestamp(currentTimeSec)} / ${formatTimestamp(bundle.durationSec)}`,
    24,
    32
  );

  // Check if near a spike
  const nearSpike = bundle.spikes.find((s) => Math.abs(s.timeSec - currentTimeSec) < 1.8);
  if (nearSpike) {
    ctx.fillStyle = nearSpike.severity === 'critical' ? '#FF1E38' : '#F59E0B';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(`SPIKE DETECTED: ${nearSpike.label.toUpperCase()}`, 24, 56);
  }

  // Bottom cue caption
  if (activePrompt) {
    ctx.fillStyle = '#FF1E38';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(activePrompt.cue.toUpperCase(), 24, height - 54);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(activePrompt.caption, 24, height - 28);
  }

  // Bottom-right quick telemetry echo
  if (activeSample) {
    ctx.textAlign = 'right';
    ctx.fillStyle = activeSample.composure < 40 ? '#FF1E38' : '#FFFFFF';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`${activeSample.composure}% COMPOSURE`, width - 24, height - 28);
    ctx.textAlign = 'left';
  }
}
