import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

const CallToActionInner = ({
  brand,
  tagline,
  badge,
}: {
  readonly brand: string;
  readonly tagline: string;
  readonly badge: string;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      <div style={{ padding: `0 ${SAFE_X}px`, width: "100%", display: "flex", flexDirection: "column", gap: 48 }}>
        <span
          style={{
            fontFamily: fonts.display,
            fontWeight: 700,
            fontSize: 150,
            color: colors.label,
            translate: interpolate(frame, [0, 0.6 * fps], ["0px 40px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {brand}
        </span>
        <span
          style={{
            fontFamily: fonts.sans,
            fontWeight: 600,
            fontSize: 72,
            lineHeight: 1.15,
            color: colors.label,
            opacity: interpolate(frame, [0.4 * fps, 0.9 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {tagline}
        </span>
        <span
          style={{
            alignSelf: "flex-start",
            marginTop: 24,
            padding: "28px 56px",
            borderRadius: 20,
            backgroundColor: colors.hivis,
            color: colors.graphite,
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: 60,
            scale: interpolate(frame, [0.9 * fps, 1.3 * fps], [0.9, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 14 }),
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0.9 * fps, 1.1 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {badge}
        </span>
      </div>
    </>
  );
};

export const CallToAction = Interactive.create({
  Component: CallToActionInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    brand: { type: "string", default: "", description: "Brand" },
    tagline: { type: "string", default: "", description: "Tagline" },
    badge: { type: "string", default: "", description: "Badge" },
  },
});
