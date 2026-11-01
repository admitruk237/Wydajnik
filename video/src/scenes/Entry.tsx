import { Easing, interpolate, Interactive, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts, SAFE_X } from "../theme";

const TYPE_SECONDS_PER_CHAR = 0.07;

type Field = { label: string; value: string; startSecond: number };

const TypedField = ({ field }: { readonly field: Field }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = field.startSecond * fps;
  const visibleChars = Math.max(
    0,
    Math.min(field.value.length, Math.floor((frame - start) / (TYPE_SECONDS_PER_CHAR * fps))),
  );
  const isActive = frame >= start && visibleChars < field.value.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <span style={{ fontFamily: fonts.sans, fontWeight: 600, fontSize: 40, color: colors.graphite }}>
        {field.label}
      </span>
      <div
        style={{
          height: 112,
          borderRadius: 18,
          border: `3px solid ${isActive ? colors.graphite : "rgba(34,38,42,0.18)"}`,
          backgroundColor: colors.label,
          display: "flex",
          alignItems: "center",
          padding: "0 32px",
          fontFamily: fonts.sans,
          fontSize: 56,
          color: colors.graphite,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {field.value.slice(0, visibleChars)}
      </div>
    </div>
  );
};

const EntryInner = ({
  title,
  fields,
  buttonLabel,
}: {
  readonly title: string;
  readonly fields: Field[];
  readonly buttonLabel: string;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pressAt = 4.2 * fps;

  return (
    <>
      <div style={{ padding: `0 ${SAFE_X}px`, width: "100%" }}>
        <p
          style={{
            margin: "0 0 48px",
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: 84,
            lineHeight: 1.1,
            color: colors.graphite,
          }}
        >
          {title}
        </p>
        <div
          style={{
            backgroundColor: colors.label,
            borderRadius: 32,
            border: "3px solid rgba(34,38,42,0.12)",
            padding: 56,
            display: "flex",
            flexDirection: "column",
            gap: 40,
            translate: interpolate(frame, [0, 0.6 * fps], ["0px 80px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {fields.map((field) => (
            <TypedField key={field.label} field={field} />
          ))}
          <div
            style={{
              marginTop: 16,
              height: 120,
              borderRadius: 18,
              backgroundColor: colors.hivis,
              color: colors.graphite,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: fonts.sans,
              fontWeight: 700,
              fontSize: 52,
              scale: interpolate(frame, [pressAt, pressAt + 0.12 * fps, pressAt + 0.3 * fps], [1, 0.94, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {buttonLabel}
          </div>
        </div>
      </div>
    </>
  );
};

export const Entry = Interactive.create({
  Component: EntryInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    title: { type: "string", default: "", description: "Title" },
    buttonLabel: { type: "string", default: "", description: "Button label" },
  },
});
