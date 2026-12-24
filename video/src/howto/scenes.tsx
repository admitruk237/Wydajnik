import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";
import type { HowToCopy } from "./copy";
import { Panel, PressButton, StepShell, typedText } from "./parts";

const TOTAL_STEPS = 7;
const SELECT_AT_SECOND = 1.1;

const ChoiceCard = ({
  title,
  hint,
  isSelected,
}: {
  readonly title: string;
  readonly hint: string;
  readonly isSelected: boolean;
}) => (
  <div
    style={{
      flex: 1,
      padding: 36,
      borderRadius: 22,
      backgroundColor: colors.label,
      border: `5px solid ${isSelected ? colors.graphite : "rgba(34,38,42,0.14)"}`,
      boxShadow: isSelected ? `inset 0 -14px 0 ${colors.hivis}` : "none",
    }}
  >
    <div style={{ fontFamily: fonts.sans, fontWeight: 700, fontSize: 48, color: colors.graphite }}>{title}</div>
    <div style={{ marginTop: 14, fontFamily: fonts.sans, fontSize: 34, lineHeight: 1.25, color: colors.graphiteSoft }}>
      {hint}
    </div>
  </div>
);

export const ChooseScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isSelected = frame >= SELECT_AT_SECOND * fps;

  return (
    <StepShell label={copy.stepOf(1, TOTAL_STEPS)} title={copy.chooseTitle}>
      <div style={{ display: "flex", gap: 28 }}>
        <ChoiceCard title={copy.zlecenie} hint={copy.zlecenieHint} isSelected={isSelected} />
        <ChoiceCard title={copy.umowa} hint={copy.umowaHint} isSelected={false} />
      </div>
      <div style={{ marginTop: 40, opacity: isSelected ? 1 : 0.35 }}>
        <PressButton label={copy.startButton} pressAtSecond={2.4} />
      </div>
    </StepShell>
  );
};

const FRAMES_PER_CHAR = 2;

export const TypedRow = ({ label, value, startSecond }: { readonly label: string; readonly value: string; readonly startSecond: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = startSecond * fps;
  const shown = typedText(value, frame, start, FRAMES_PER_CHAR);
  const isActive = frame >= start && shown.length < value.length;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
      <span style={{ fontFamily: fonts.sans, fontWeight: 600, fontSize: 34, color: colors.graphite }}>{label}</span>
      <div
        style={{
          height: 96,
          borderRadius: 16,
          border: `3px solid ${isActive ? colors.graphite : "rgba(34,38,42,0.18)"}`,
          display: "flex",
          alignItems: "center",
          padding: "0 26px",
          fontFamily: fonts.sans,
          fontSize: 48,
          color: colors.graphite,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {shown}
      </div>
    </div>
  );
};

export const EntryScene = ({ copy }: { readonly copy: HowToCopy }) => (
  <StepShell label={copy.stepOf(3, TOTAL_STEPS)} title={copy.entryTitle}>
    <Panel style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      <TypedRow label={copy.pointsLabel} value="1240" startSecond={0.5} />
      <div style={{ display: "flex", gap: 24 }}>
        <TypedRow label={copy.startLabel} value="18:00" startSecond={1.1} />
        <TypedRow label={copy.endLabel} value="04:00" startSecond={1.7} />
      </div>
      <PressButton label={copy.saveButton} pressAtSecond={2.7} />
    </Panel>
  </StepShell>
);

const LEVELS = [
  { level: 1, min: 0, max: 145.99, rate: 28 },
  { level: 2, min: 146, max: 155.99, rate: 30 },
  { level: 3, min: 156, max: 999, rate: 33 },
];
const RESULT_FROM = 130;
const RESULT_TO = 148;
const MONTH_FROM = 0;
const MONTH_TO = 5073;

export const ResultScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const value = interpolate(frame, [0.3 * fps, 2.4 * fps], [RESULT_FROM, RESULT_TO], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.33, 0, 0.2, 1),
  });
  const money = interpolate(frame, [0.3 * fps, 2.4 * fps], [MONTH_FROM, MONTH_TO], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const activeIndex = LEVELS.findIndex((level) => value >= level.min && value <= level.max);
  const current = LEVELS[activeIndex];

  return (
    <StepShell label={copy.stepOf(4, TOTAL_STEPS)} title={copy.resultTitle}>
      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
          <div>
            <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 132, lineHeight: 1, color: colors.graphite }}>
              {Math.round(value)}
            </div>
            <div style={{ marginTop: 8, fontFamily: fonts.sans, fontSize: 34, color: colors.graphiteSoft }}>{copy.unit}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: fonts.sans, fontSize: 32, color: colors.graphiteSoft }}>{copy.monthLabel}</div>
            <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 72, color: colors.graphite }}>
              {Math.round(money).toLocaleString("uk-UA")} PLN
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 44 }}>
          {LEVELS.map((level, index) => (
            <div
              key={level.level}
              style={{
                flex: 1,
                height: 40,
                borderRadius: 8,
                backgroundColor: index < activeIndex ? colors.graphite : index === activeIndex ? colors.hivis : colors.concreteDeep,
              }}
            />
          ))}
        </div>
        <div style={{ marginTop: 28, fontFamily: fonts.sans, fontWeight: 700, fontSize: 48, color: colors.graphite }}>
          {copy.levelWord} {current.level} — {current.rate} {copy.perHour}
        </div>
        <div
          style={{
            marginTop: 12,
            fontFamily: fonts.sans,
            fontSize: 36,
            color: colors.graphiteSoft,
            opacity: interpolate(frame, [2.6 * fps, 2.9 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {copy.nextLevelNote}
        </div>
      </Panel>
    </StepShell>
  );
};

const CALENDAR_DAYS = 14;
const DAYS_IN_WEEK = 7;
const OFF_WEEKDAYS = [5, 6];
const PAINT_START_SECOND = 0.6;
const PAINT_SECONDS_PER_DAY = 0.11;
const WEEK_SHIFTS = ["18–02", "22–06"];

const StampChip = ({ label, isActive }: { readonly label: string; readonly isActive: boolean }) => (
  <div
    style={{
      flex: 1,
      padding: "16px 0",
      borderRadius: 14,
      textAlign: "center",
      fontFamily: fonts.sans,
      fontWeight: 700,
      fontSize: 36,
      backgroundColor: isActive ? colors.graphite : colors.label,
      color: isActive ? colors.label : colors.graphite,
      border: `3px solid ${isActive ? colors.graphite : "rgba(34,38,42,0.14)"}`,
    }}
  >
    {label}
  </div>
);

export const ScheduleScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const noteAt = (PAINT_START_SECOND + CALENDAR_DAYS * PAINT_SECONDS_PER_DAY + 0.3) * fps;
  const secondWeekAt = (PAINT_START_SECOND + DAYS_IN_WEEK * PAINT_SECONDS_PER_DAY) * fps;
  const activeWeek = frame >= secondWeekAt ? 1 : 0;

  return (
    <StepShell label={copy.stepOf(6, TOTAL_STEPS)} title={copy.scheduleTitle}>
      <Panel>
        <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
          {WEEK_SHIFTS.map((shift, week) => (
            <StampChip key={shift} label={shift} isActive={week === activeWeek} />
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 14 }}>
          {copy.weekdays.map((weekday) => (
            <div key={weekday} style={{ textAlign: "center", fontFamily: fonts.sans, fontSize: 30, color: colors.graphiteSoft }}>
              {weekday}
            </div>
          ))}
          {Array.from({ length: CALENDAR_DAYS }, (_, index) => {
            const isOff = OFF_WEEKDAYS.includes(index % DAYS_IN_WEEK);
            const isPainted = frame >= (PAINT_START_SECOND + index * PAINT_SECONDS_PER_DAY) * fps;
            const background = !isPainted ? colors.label : isOff ? colors.concreteDeep : colors.graphite;
            const shift = WEEK_SHIFTS[Math.floor(index / DAYS_IN_WEEK)];
            return (
              <div
                key={index}
                style={{
                  aspectRatio: "1 / 1",
                  borderRadius: 14,
                  border: `3px solid ${isPainted ? "transparent" : "rgba(34,38,42,0.14)"}`,
                  backgroundColor: background,
                  color: isPainted && !isOff ? colors.label : colors.graphite,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  fontFamily: fonts.sans,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 32 }}>{index + 1}</span>
                {isPainted && !isOff && <span style={{ fontSize: 20 }}>{shift}</span>}
              </div>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 32,
            padding: "20px 26px",
            borderRadius: 16,
            border: `3px solid ${colors.signal}`,
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: 34,
            color: colors.signal,
            opacity: interpolate(frame, [noteAt, noteAt + 0.3 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {copy.overtimeNote}
        </div>
      </Panel>
    </StepShell>
  );
};

export const FinalScene = ({ copy }: { readonly copy: HowToCopy }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: colors.graphite,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 88,
        gap: 40,
      }}
    >
      <span style={{ fontFamily: fonts.sans, fontWeight: 700, fontSize: 84, lineHeight: 1.05, color: colors.label }}>
        {copy.finalTitle}
      </span>
      <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 112, color: colors.label }}>Wydajnik</span>
      <span
        style={{
          alignSelf: "flex-start",
          padding: "26px 52px",
          borderRadius: 20,
          backgroundColor: colors.hivis,
          color: colors.graphite,
          fontFamily: fonts.sans,
          fontWeight: 700,
          fontSize: 52,
          opacity: interpolate(frame, [0.5 * fps, 0.8 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {copy.finalCta}
      </span>
    </div>
  );
};
