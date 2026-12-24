import type React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";

export const PAD = 88;

export const StepShell = ({
  label,
  title,
  children,
}: {
  readonly label: string;
  readonly title: string;
  readonly children: React.ReactNode;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: `${PAD}px ${PAD}px`,
        display: "flex",
        flexDirection: "column",
        backgroundColor: colors.concrete,
      }}
    >
      <span
        style={{
          alignSelf: "flex-start",
          padding: "10px 22px",
          borderRadius: 12,
          border: `3px solid ${colors.graphite}`,
          fontFamily: fonts.sans,
          fontWeight: 700,
          fontSize: 34,
          color: colors.graphite,
        }}
      >
        {label}
      </span>
      <h2
        style={{
          margin: "28px 0 0",
          fontFamily: fonts.sans,
          fontWeight: 700,
          fontSize: 68,
          lineHeight: 1.08,
          letterSpacing: "-0.01em",
          color: colors.graphite,
          opacity: interpolate(frame, [0, 0.35 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0, 0.5 * fps], ["0px 24px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        {title}
      </h2>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
};

export const Panel = ({ children, style }: { readonly children: React.ReactNode; readonly style?: React.CSSProperties }) => (
  <div
    style={{
      backgroundColor: colors.label,
      borderRadius: 28,
      border: "3px solid rgba(34,38,42,0.12)",
      padding: 44,
      ...style,
    }}
  >
    {children}
  </div>
);

export const PressButton = ({
  label,
  pressAtSecond,
  tone = "hivis",
}: {
  readonly label: string;
  readonly pressAtSecond: number;
  readonly tone?: "hivis" | "graphite";
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = pressAtSecond * fps;

  return (
    <div
      style={{
        height: 104,
        borderRadius: 18,
        backgroundColor: tone === "hivis" ? colors.hivis : colors.graphite,
        color: tone === "hivis" ? colors.graphite : colors.label,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: fonts.sans,
        fontWeight: 700,
        fontSize: 44,
        scale: interpolate(frame, [at, at + 0.12 * fps, at + 0.3 * fps], [1, 0.94, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {label}
    </div>
  );
};

export function typedText(value: string, frame: number, startFrame: number, framesPerChar: number): string {
  const count = Math.max(0, Math.min(value.length, Math.floor((frame - startFrame) / framesPerChar)));
  return value.slice(0, count);
}
