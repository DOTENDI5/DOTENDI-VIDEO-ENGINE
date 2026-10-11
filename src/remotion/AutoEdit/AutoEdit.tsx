import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { cutFadeGain, fadeGain, musicVolumeAt } from "../../editor/audio.ts";
import { shakeOffset } from "../../editor/effects.ts";
import { clamp } from "../../editor/math.ts";
import type { BrollClip, EditPlan } from "../../editor/types.ts";
import { cameraAt, cutTransitionAt } from "../../editor/zoom.ts";
import { Captions } from "./Captions.tsx";
import { EffectsLayer } from "./Effects.tsx";
import { LottieOverlay } from "./LottieOverlay.tsx";
import { type MediaBase, mediaUrl } from "./media.ts";

export type AutoEditProps = { plan: EditPlan; media: MediaBase };

/** Vidéo principale découpée + caméra virtuelle (zoom, déplacement, shake, flou). */
const MainVideo: React.FC<AutoEditProps> = ({ plan, media }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const segs = plan.timeline.segments;
  const segIndex = Math.max(0, segs.findIndex((s) => frame >= s.editStartFrame && frame < s.editEndFrame));
  const cam = cameraAt(t, plan.zooms, plan.baseScales[segIndex] ?? 1, plan.zoom);
  const tr = cutTransitionAt(t, plan.cutTransitions, plan.zoom.intensity, cam.anchorX);

  let shakeX = tr.shiftX * width;
  let shakeY = 0;
  let blur = tr.blurPx * (width / 1080);
  for (const e of plan.effects) {
    if (t < e.start || t >= e.start + e.duration) continue;
    if (e.kind === "shake" || e.kind === "impact") {
      const o = shakeOffset(t, e, 18 * (width / 1080));
      shakeX += o.x;
      shakeY += o.y;
    } else if (e.kind === "flou") {
      blur = Math.max(blur, 18 * e.intensity * Math.sin(Math.PI * clamp((t - e.start) / e.duration)));
    }
  }
  const src = mediaUrl(media, plan.source.media);
  const objectPosition = `${plan.zoom.anchorX * 100}% ${plan.zoom.anchorY * 100}%`;

  return (
    <AbsoluteFill
      style={{
        transformOrigin: `${cam.anchorX * 100}% ${cam.anchorY * 100}%`,
        // La poussée de transition reste ≥ 1 : jamais de bande noire, même pendant un glissement.
        transform: `translate(${cam.translateX * width + shakeX}px, ${cam.translateY * height + shakeY}px) scale(${cam.scale * tr.scaleMul})`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
      }}
    >
      {segs.map((s, i) => (
        <Sequence key={s.index} from={s.editStartFrame} durationInFrames={s.editEndFrame - s.editStartFrame} layout="none">
          <OffthreadVideo
            src={src}
            trimBefore={s.srcStartFrame}
            volume={(f) => plan.audio.voiceVolume * cutFadeGain(f, s.editEndFrame - s.editStartFrame, plan.audio.cutFadeFrames, i === 0, i === segs.length - 1)}
            style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition }}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const BrollLayer: React.FC<{ clip: BrollClip; media: MediaBase }> = ({ clip, media }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const opacity = fadeGain(t, clip.duration, clip.fadeSec, clip.fadeSec);
  const k = width / 1080;
  const box: React.CSSProperties =
    clip.mode === "pleinEcran"
      ? { left: 0, top: 0, width, height }
      : clip.mode === "fenetre"
        ? { left: width * 0.08, top: height * 0.14, width: width * 0.84, height: width * 0.84 * 0.62, borderRadius: 28 * k, overflow: "hidden", boxShadow: `0 ${16 * k}px ${48 * k}px rgba(0,0,0,.5)` }
        : {
            // Incrustation : coin choisi par l'utilisateur, toujours hors de la zone des sous-titres.
            ...((clip.corner ?? "hautDroite").endsWith("Gauche") ? { left: width * 0.06 } : { right: width * 0.12 }),
            top: height * ((clip.corner ?? "hautDroite").startsWith("milieu") ? 0.32 : 0.1),
            width: width * 0.34,
            height: width * 0.34 * 1.2,
            borderRadius: 22 * k,
            overflow: "hidden",
            border: `${4 * k}px solid #fff`,
          };
  const fill: React.CSSProperties = { width: "100%", height: "100%", objectFit: clip.fit };
  return (
    <div style={{ position: "absolute", opacity, ...box }}>
      {clip.mediaType === "image" ? (
        <Img src={mediaUrl(media, clip.media)} style={fill} />
      ) : (
        <OffthreadVideo src={mediaUrl(media, clip.media)} trimBefore={Math.round(clip.srcIn * fps)} muted={!clip.keepAudio} volume={(f) => clip.volume * fadeGain(f / fps, clip.duration, clip.fadeSec, clip.fadeSec)} style={fill} />
      )}
    </div>
  );
};

const Logo: React.FC<{ plan: EditPlan; media: MediaBase }> = ({ plan, media }) => {
  const { width, height } = useVideoConfig();
  const l = plan.theme.logo;
  if (!l.enabled || (!l.media && !l.text)) return null;
  const k = width / 1080;
  const vertical = height > width * 1.2;
  const mx = width * (vertical ? 0.06 : 0.04);
  const my = height * (vertical ? 0.07 : 0.05);
  const pos: React.CSSProperties = {
    ...(l.position.startsWith("haut") ? { top: my } : { bottom: my }),
    ...(l.position.endsWith("Gauche") ? { left: mx } : { right: mx }),
  };
  return (
    <div style={{ position: "absolute", ...pos, opacity: l.opacity }}>
      {l.media ? (
        <Img src={mediaUrl(media, l.media)} style={{ height: l.sizePx * 2 * k, width: "auto" }} />
      ) : (
        <span style={{ fontFamily: `"${plan.theme.fonts.title}", sans-serif`, fontWeight: 900, fontSize: l.sizePx * k, color: plan.theme.colors.text, letterSpacing: "0.08em", textShadow: `0 2px 10px ${plan.theme.colors.shadow}`, borderBottom: `${4 * k}px solid ${plan.theme.colors.accent}` }}>{l.text}</span>
      )}
    </div>
  );
};

export const AutoEdit: React.FC<AutoEditProps> = ({ plan, media }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const totalSec = durationInFrames / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <MainVideo plan={plan} media={media} />
      {plan.brolls.map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.max(1, Math.round(c.duration * fps))} layout="none">
          <BrollLayer clip={c} media={media} />
        </Sequence>
      ))}
      <EffectsLayer effects={plan.effects} theme={plan.theme} fades={plan.fades} />
      {plan.effects
        .filter((e) => e.kind === "lottie" && e.media)
        .map((e) => (
          <Sequence key={e.id} from={Math.round(e.start * fps)} durationInFrames={Math.max(1, Math.round(e.duration * fps))} layout="none">
            <LottieOverlay src={mediaUrl(media, e.media!)} x={e.x ?? 0.5} y={e.y ?? 0.3} scale={e.scale ?? 0.4} />
          </Sequence>
        ))}
      {plan.captions.settings.enabled ? <Captions pages={plan.captions.pages} s={plan.captions.settings} theme={plan.theme} /> : null}
      <Logo plan={plan} media={media} />
      {plan.sfx.map((e) => (
        <Sequence key={e.id} from={Math.round(e.time * fps)} durationInFrames={Math.round(4 * fps)} layout="none">
          <Audio src={mediaUrl(media, e.media)} volume={() => clamp(e.volume, 0, 2)} />
        </Sequence>
      ))}
      {plan.music.enabled && plan.music.media ? (
        <Audio
          src={mediaUrl(media, plan.music.media)}
          loop={plan.music.loop}
          trimBefore={Math.round(plan.music.startOffsetSec * fps)}
          volume={(f) => musicVolumeAt(f / fps, totalSec, plan.music, plan.voiceIntervals, plan.musicDips)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
