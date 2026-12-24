import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Panel, PressButton } from "../howto/parts";
import { TypedRow } from "../howto/scenes";
import { colors, fonts } from "../theme";
import { FadeUp, SplitScene } from "./parts";

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

export const QuestionScene = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 120px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        backgroundColor: colors.concrete,
      }}
    >
      <FadeUp
        style={{
          fontFamily: fonts.sans,
          fontWeight: 700,
          fontSize: 172,
          lineHeight: 1,
          letterSpacing: "-0.03em",
          color: colors.graphite,
        }}
      >
        How much did you
        <br />
        earn this shift?
      </FadeUp>
      <div
        style={{
          marginTop: 60,
          height: 32,
          backgroundColor: colors.hivis,
          transformOrigin: "left center",
          scale: interpolate(frame, [0.6 * fps, 1.5 * fps], ["0 1", "1 1"], {
            ...CLAMP,
            easing: Easing.bezier(0.65, 0, 0.35, 1),
          }),
        }}
      />
    </div>
  );
};

export const LogScene = () => (
  <SplitScene title="Log the shift" note="Points, hours and manager hours in half a minute" noteAtSecond={0.4}>
    <Panel style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div style={{ display: "flex", gap: 24 }}>
        <TypedRow label="Points" value="1050" startSecond={0.6} />
        <TypedRow label="Manager hours" value="1" startSecond={2.2} />
      </div>
      <div style={{ display: "flex", gap: 24 }}>
        <TypedRow label="Start" value="06:00" startSecond={1.1} />
        <TypedRow label="End" value="14:00" startSecond={1.6} />
      </div>
      <PressButton label="Save entry" pressAtSecond={3} />
    </Panel>
  </SplitScene>
);

const LADDER = [
  { from: 0, rate: 28 },
  { from: 146, rate: 30 },
  { from: 156, rate: 33 },
];
const SHIFT_POINTS = 1050;
const SHIFT_HOURS = 8;
const MANAGER_HOURS = 1;

export const ProductivityScene = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const excludedHours = interpolate(frame, [1.5 * fps, 2.6 * fps], [0, MANAGER_HOURS], {
    ...CLAMP,
    easing: Easing.bezier(0.33, 0, 0.2, 1),
  });
  const productivity = SHIFT_POINTS / (SHIFT_HOURS - excludedHours);
  const activeIndex = LADDER.filter(({ from }) => productivity >= from).length - 1;

  return (
    <SplitScene title="See your level at once" note="Manager hours are paid but never lower your result" noteAtSecond={1.5}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
        <span
          style={{
            fontFamily: fonts.display,
            fontWeight: 700,
            fontSize: 260,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {Math.round(productivity)}
        </span>
        <span style={{ fontSize: 48, color: colors.graphiteSoft, whiteSpace: "nowrap" }}>points/h</span>
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 64 }}>
        {LADDER.map(({ rate }, index) => {
          const isActive = index === activeIndex;
          return (
            <div key={rate} style={{ flex: 1 }}>
              <div
                style={{
                  height: 64,
                  borderRadius: 10,
                  backgroundColor: isActive ? colors.hivis : index < activeIndex ? colors.graphite : colors.concreteDeep,
                }}
              />
              <div
                style={{
                  marginTop: 20,
                  fontSize: 44,
                  fontWeight: isActive ? 700 : 400,
                  color: isActive ? colors.graphite : colors.graphiteSoft,
                }}
              >
                {rate} PLN/h
              </div>
            </div>
          );
        })}
      </div>
    </SplitScene>
  );
};

const SHIFT_EARNINGS = [224, 240, 224, 264, 240, 240, 264, 224, 240, 264, 264, 240, 224, 264, 240, 264, 264, 240, 264, 264];
const HIGHEST_EARNING = Math.max(...SHIFT_EARNINGS);
const LOWEST_EARNING = Math.min(...SHIFT_EARNINGS);
const MONTH_TOTAL = SHIFT_EARNINGS.reduce((sum, earning) => sum + earning, 0);
const SHORTEST_BAR = 150;
const TALLEST_BAR = 330;
const BARS_START_SECOND = 0.4;
const SECONDS_PER_BAR = 0.09;

export const MonthScene = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barsEnd = (BARS_START_SECOND + SHIFT_EARNINGS.length * SECONDS_PER_BAR + 0.3) * fps;
  const total = interpolate(frame, [BARS_START_SECOND * fps, barsEnd], [0, MONTH_TOTAL], CLAMP);

  return (
    <SplitScene title="Follow the whole month" note="Night hours, overtime, bonuses and leave included" noteAtSecond={0.5}>
      <Panel style={{ padding: 52 }}>
        <div
          style={{
            fontFamily: fonts.display,
            fontWeight: 700,
            fontSize: 124,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {Math.round(total).toLocaleString("en-US")} PLN
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: TALLEST_BAR, marginTop: 48 }}>
          {SHIFT_EARNINGS.map((earning, index) => {
            const start = (BARS_START_SECOND + index * SECONDS_PER_BAR) * fps;
            return (
              <div
                key={index}
                style={{
                  flex: 1,
                  height: interpolate(earning, [LOWEST_EARNING, HIGHEST_EARNING], [SHORTEST_BAR, TALLEST_BAR]),
                  borderRadius: 8,
                  backgroundColor: index === SHIFT_EARNINGS.length - 1 ? colors.hivis : colors.graphite,
                  transformOrigin: "center bottom",
                  scale: interpolate(frame, [start, start + 0.5 * fps], ["1 0", "1 1"], { ...CLAMP, easing: EASE_OUT }),
                }}
              />
            );
          })}
        </div>
      </Panel>
    </SplitScene>
  );
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEK_SHIFTS = ["06–14", "14–22", "22–06"];
const FIRST_DAY_OFF = 5;
const PAINT_START_SECOND = 0.5;
const PAINT_SECONDS_PER_DAY = 0.08;

export const PlanScene = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <SplitScene title="Plan the shifts" note="Overtime is worked out from your schedule" noteAtSecond={0.5}>
      <Panel style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 14 }}>
        {WEEKDAYS.map((weekday) => (
          <div key={weekday} style={{ textAlign: "center", fontSize: 34, color: colors.graphiteSoft }}>
            {weekday}
          </div>
        ))}
        {WEEK_SHIFTS.flatMap((shift, week) =>
          WEEKDAYS.map((weekday, day) => {
            const index = week * WEEKDAYS.length + day;
            const isOff = day >= FIRST_DAY_OFF;
            const isPainted = frame >= (PAINT_START_SECOND + index * PAINT_SECONDS_PER_DAY) * fps;
            const isNight = shift === WEEK_SHIFTS[WEEK_SHIFTS.length - 1];
            const shiftColor = isNight ? colors.night : colors.graphite;
            return (
              <div
                key={`${weekday}-${shift}`}
                style={{
                  height: 148,
                  borderRadius: 16,
                  border: `3px solid ${isPainted ? "transparent" : "rgba(34,38,42,0.14)"}`,
                  backgroundColor: isPainted ? (isOff ? colors.concreteDeep : shiftColor) : colors.label,
                  color: isPainted && !isOff ? colors.label : colors.graphite,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 46 }}>{index + 1}</span>
                {isPainted && !isOff && <span style={{ fontSize: 28, whiteSpace: "nowrap" }}>{shift}</span>}
              </div>
            );
          }),
        )}
      </Panel>
    </SplitScene>
  );
};

export const OutroScene = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      padding: "0 120px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      backgroundColor: colors.graphite,
      fontFamily: fonts.sans,
      color: colors.label,
    }}
  >
    <FadeUp style={{ fontWeight: 700, fontSize: 148, lineHeight: 1.02, letterSpacing: "-0.03em" }}>
      Your pay, clear
      <br />
      after every shift
    </FadeUp>
    <FadeUp atSecond={0.6} style={{ marginTop: 56, fontSize: 56, color: colors.hivis }}>
      Two contract types, four languages
    </FadeUp>
  </div>
);
