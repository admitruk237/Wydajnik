import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

type Fact = { label: string; value: string; tone: "night" | "signal" | "plain" };

const toneColor: Record<Fact["tone"], string> = {
  night: colors.night,
  signal: colors.signal,
  plain: colors.graphite,
};

const FactRow = ({ fact, index }: { readonly fact: Fact; readonly index: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = (1.6 + index * 0.3) * fps;

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        paddingTop: 28,
        borderTop: "3px solid rgba(34,38,42,0.14)",
        opacity: interpolate(frame, [start, start + 0.3 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <span style={{ fontFamily: fonts.sans, fontSize: 48, color: colors.graphiteSoft }}>{fact.label}</span>
      <span
        style={{
          fontFamily: fonts.sans,
          fontWeight: 700,
          fontSize: 56,
          color: toneColor[fact.tone],
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {fact.value}
      </span>
    </div>
  );
};

const MoneyInner = ({
  label,
  amount,
  currency,
  facts,
}: {
  readonly label: string;
  readonly amount: number;
  readonly currency: string;
  readonly facts: Fact[];
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shown = interpolate(frame, [0.2 * fps, 1.6 * fps], [0, amount], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <>
      <div style={{ padding: `0 ${SAFE_X}px`, width: "100%", display: "flex", flexDirection: "column", gap: 28 }}>
        <span style={{ fontFamily: fonts.sans, fontSize: 52, color: colors.graphiteSoft }}>{label}</span>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginBottom: 48 }}>
          <span
            style={{
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: 190,
              lineHeight: 1,
              color: colors.graphite,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Math.round(shown).toLocaleString("uk-UA")}
          </span>
          <span style={{ fontFamily: fonts.sans, fontSize: 56, color: colors.graphiteSoft }}>{currency}</span>
        </div>
        {facts.map((fact, index) => (
          <FactRow key={fact.label} fact={fact} index={index} />
        ))}
      </div>
    </>
  );
};

export const Money = Interactive.create({
  Component: MoneyInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    label: { type: "string", default: "", description: "Label" },
    currency: { type: "string", default: "PLN", description: "Currency" },
  },
});
