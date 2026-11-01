import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";
import type { HowToCopy } from "./copy";
import { Panel, PressButton, StepShell } from "./parts";

const TOTAL_STEPS = 7;
const ROW_START_SECOND = 0.5;
const ROW_GAP_SECOND = 0.45;
const DEFAULT_LADDER_RATES = [28, 30, 33];

const RevealRows = ({ rows }: { readonly rows: [string, string][] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {rows.map(([label, value], index) => {
        const start = (ROW_START_SECOND + index * ROW_GAP_SECOND) * fps;
        return (
          <div
            key={label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 24,
              padding: "22px 0",
              borderTop: index === 0 ? "none" : "3px solid rgba(34,38,42,0.1)",
              opacity: interpolate(frame, [start, start + 0.3 * fps], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <span style={{ fontFamily: fonts.sans, fontSize: 38, color: colors.graphiteSoft }}>{label}</span>
            <span
              style={{
                fontFamily: fonts.sans,
                fontWeight: 700,
                fontSize: 44,
                color: colors.graphite,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              {value}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const FadeInLine = ({ atFrame, children }: { readonly atFrame: number; readonly children: React.ReactNode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        opacity: interpolate(frame, [atFrame, atFrame + 0.3 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </div>
  );
};

export const DefaultsScene = ({ copy }: { readonly copy: HowToCopy }) => (
  <StepShell label={copy.stepOf(2, TOTAL_STEPS)} title={copy.defaultsTitle}>
    <Panel style={{ paddingTop: 20, paddingBottom: 36 }}>
      <RevealRows rows={copy.defaultsRows} />
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        {DEFAULT_LADDER_RATES.map((rate) => (
          <div key={rate} style={{ flex: 1 }}>
            <div style={{ height: 30, borderRadius: 8, backgroundColor: colors.concreteDeep }} />
            <div style={{ marginTop: 10, fontFamily: fonts.sans, fontSize: 32, color: colors.graphiteSoft }}>
              {rate} {copy.perHour}
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 30 }}>
        <PressButton label={copy.startButton} pressAtSecond={2.6} />
      </div>
    </Panel>
  </StepShell>
);

export const MoneyScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const { fps } = useVideoConfig();
  const totalAt = (ROW_START_SECOND + copy.moneyRows.length * ROW_GAP_SECOND) * fps;

  return (
    <StepShell label={copy.stepOf(5, TOTAL_STEPS)} title={copy.moneyTitle}>
      <Panel style={{ paddingTop: 20 }}>
        <RevealRows rows={copy.moneyRows} />
        <FadeInLine atFrame={totalAt}>
          <div
            style={{
              marginTop: 12,
              paddingTop: 24,
              borderTop: `4px solid ${colors.graphite}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span style={{ fontFamily: fonts.sans, fontWeight: 700, fontSize: 40, color: colors.graphite }}>
              {copy.moneyTotalLabel}
            </span>
            <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 64, color: colors.graphite }}>
              5 073 PLN
            </span>
          </div>
        </FadeInLine>
      </Panel>
    </StepShell>
  );
};

export const DayOffScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const { fps } = useVideoConfig();
  const noteAt = (ROW_START_SECOND + copy.dayOffRows.length * ROW_GAP_SECOND) * fps;

  return (
    <StepShell label={copy.stepOf(7, TOTAL_STEPS)} title={copy.dayOffTitle}>
      <Panel style={{ paddingTop: 20 }}>
        <RevealRows rows={copy.dayOffRows} />
        <FadeInLine atFrame={noteAt}>
          <div
            style={{
              marginTop: 16,
              padding: "18px 24px",
              borderRadius: 14,
              backgroundColor: colors.concrete,
              fontFamily: fonts.sans,
              fontSize: 34,
              color: colors.graphite,
            }}
          >
            {copy.dayOffNote}
          </div>
        </FadeInLine>
      </Panel>
    </StepShell>
  );
};
