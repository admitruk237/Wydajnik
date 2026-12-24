import type React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SAFE_AREA = "88px 120px";

export const FadeUp = ({
  atSecond = 0,
  style,
  children,
}: {
  readonly atSecond?: number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = atSecond * fps;

  return (
    <div
      style={{
        ...style,
        opacity: interpolate(frame, [at, at + 0.35 * fps], [0, 1], CLAMP),
        translate: interpolate(frame, [at, at + 0.6 * fps], ["0px 32px", "0px 0px"], {
          ...CLAMP,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      {children}
    </div>
  );
};

export const SplitScene = ({
  title,
  note,
  noteAtSecond,
  children,
}: {
  readonly title: string;
  readonly note: string;
  readonly noteAtSecond: number;
  readonly children: React.ReactNode;
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      padding: SAFE_AREA,
      display: "flex",
      alignItems: "center",
      gap: 100,
      backgroundColor: colors.concrete,
      fontFamily: fonts.sans,
      color: colors.graphite,
    }}
  >
    <div style={{ width: 660, flexShrink: 0 }}>
      <FadeUp style={{ fontWeight: 700, fontSize: 104, lineHeight: 1.02, letterSpacing: "-0.02em" }}>{title}</FadeUp>
      <FadeUp
        atSecond={noteAtSecond}
        style={{ marginTop: 36, fontSize: 48, lineHeight: 1.25, color: colors.graphiteSoft }}
      >
        {note}
      </FadeUp>
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
  </div>
);
