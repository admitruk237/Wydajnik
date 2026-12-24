import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

const ITEM_GAP_SECONDS = 0.35;

const ProblemLine = ({ text, index }: { readonly text: string; readonly index: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = index * ITEM_GAP_SECONDS * fps;

  return (
    <div style={{ position: "relative", alignSelf: "flex-start" }}>
      <span
        style={{
          fontFamily: fonts.sans,
          fontWeight: 600,
          fontSize: 84,
          color: colors.graphite,
          opacity: interpolate(frame, [start, start + 0.3 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {text}
      </span>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "52%",
          height: 10,
          backgroundColor: colors.signal,
          transformOrigin: "left center",
          scale: interpolate(frame, [start + 1.6 * fps, start + 2 * fps], ["0 1", "1 1"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.65, 0, 0.35, 1),
          }),
        }}
      />
    </div>
  );
};

const ProblemInner = ({ title, items }: { readonly title: string; readonly items: string[] }) => (
  <>
    <div
      style={{
        padding: `0 ${SAFE_X}px`,
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 36,
      }}
    >
      <p
        style={{
          margin: "0 0 24px",
          fontFamily: fonts.sans,
          fontSize: 48,
          color: colors.graphiteSoft,
        }}
      >
        {title}
      </p>
      {items.map((item, index) => (
        <ProblemLine key={item} text={item} index={index} />
      ))}
    </div>
  </>
);

export const Problem = Interactive.create({
  Component: ProblemInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    title: { type: "string", default: "", description: "Title" },
  },
});
