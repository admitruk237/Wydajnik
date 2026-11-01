import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

type Level = { level: number; min: number; max: number; rate: number };

function activeLevelIndex(levels: Level[], value: number): number {
  const index = levels.findIndex((level) => value >= level.min && value <= level.max);
  return index === -1 ? levels.length - 1 : index;
}

const LadderInner = ({
  levels,
  fromValue,
  toValue,
  unit,
  rateSuffix,
  levelWord,
}: {
  readonly levels: Level[];
  readonly fromValue: number;
  readonly toValue: number;
  readonly unit: string;
  readonly rateSuffix: string;
  readonly levelWord: string;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const value = interpolate(frame, [0.4 * fps, 3.6 * fps], [fromValue, toValue], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.33, 0, 0.2, 1),
  });
  const active = activeLevelIndex(levels, value);
  const current = levels[active];
  const span = Math.max(1, Math.min(current.max, toValue + 20) - current.min);
  const progress = Math.min(1, Math.max(0, (value - current.min) / span));

  return (
    <>
      <div style={{ padding: `0 ${SAFE_X}px`, width: "100%" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          <span
            style={{
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: 220,
              lineHeight: 1,
              color: colors.graphite,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Math.round(value)}
          </span>
          <span style={{ fontFamily: fonts.sans, fontSize: 48, color: colors.graphiteSoft }}>{unit}</span>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 80 }}>
          {levels.map((level, index) => (
            <div
              key={level.level}
              style={{
                position: "relative",
                flex: 1,
                height: 56,
                borderRadius: 8,
                backgroundColor:
                  index < active ? colors.graphite : index === active ? colors.hivis : colors.concreteDeep,
              }}
            >
              {index === active && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    marginTop: 12,
                    left: `${progress * 100}%`,
                    width: 8,
                    height: 40,
                    translate: "-50% 0",
                    backgroundColor: colors.graphite,
                  }}
                />
              )}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 72 }}>
          {levels.map((level, index) => (
            <div
              key={level.level}
              style={{
                flex: 1,
                fontFamily: fonts.sans,
                fontSize: 40,
                fontWeight: index === active ? 700 : 400,
                color: index === active ? colors.graphite : colors.graphiteSoft,
              }}
            >
              {level.rate} {rateSuffix}
            </div>
          ))}
        </div>
        <p
          style={{
            marginTop: 72,
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: 72,
            lineHeight: 1.15,
            color: colors.graphite,
          }}
        >
          {levelWord} {current.level} — {current.rate} {rateSuffix}
        </p>
      </div>
    </>
  );
};

export const Ladder = Interactive.create({
  Component: LadderInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    unit: { type: "string", default: "", description: "Unit" },
  },
});
