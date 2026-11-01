import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

const HookInner = ({ question }: { readonly question: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      <div style={{ padding: `0 ${SAFE_X}px`, width: "100%" }}>
        <h1
          style={{
            margin: 0,
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: 120,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            color: colors.graphite,
            opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 0.6 * fps], ["0px 40px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {question}
        </h1>
        <div
          style={{
            marginTop: 56,
            height: 28,
            backgroundColor: colors.hivis,
            transformOrigin: "left center",
            scale: interpolate(frame, [0.6 * fps, 1.4 * fps], ["0 1", "1 1"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.65, 0, 0.35, 1),
            }),
          }}
        />
      </div>
    </>
  );
};

export const Hook = Interactive.create({
  Component: HookInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    question: { type: "string", default: "", description: "Question" },
  },
});
