import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useVideoConfig } from "remotion";
import { CallToAction } from "./scenes/CallToAction";
import { Entry } from "./scenes/Entry";
import { Hook } from "./scenes/Hook";
import { Ladder } from "./scenes/Ladder";
import { Money } from "./scenes/Money";
import { Problem } from "./scenes/Problem";
import { colors } from "./theme";

export const WydajnikPromo = () => {
  const { fps } = useVideoConfig();

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={3 * fps}>
        <Hook
          question="Скільки ти заробив за цю зміну?"
          style={{ backgroundColor: colors.concrete, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />

      <TransitionSeries.Sequence name="Problem" durationInFrames={4 * fps}>
        <Problem
          title="Рахуєш на калькуляторі?"
          items={["Пункти за годину", "Пороги й ставки", "Нічні та надгодини"]}
          style={{ backgroundColor: colors.concrete, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />

      <TransitionSeries.Sequence name="Entry" durationInFrames={5.5 * fps}>
        <Entry
          title="Внось зміну за 10 секунд"
          buttonLabel="Зберегти запис"
          fields={[
            { label: "Кількість пунктів", value: "1240", startSecond: 0.6 },
            { label: "Початок зміни", value: "18:00", startSecond: 1.7 },
            { label: "Кінець зміни", value: "04:00", startSecond: 2.7 },
          ]}
          style={{ backgroundColor: colors.concrete, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />

      <TransitionSeries.Sequence name="Ladder" durationInFrames={5.5 * fps}>
        <Ladder
          unit="пунктів/год"
          rateSuffix="PLN/год"
          levelWord="Поріг"
          fromValue={128}
          toValue={158}
          levels={[
            { level: 1, min: 0, max: 145.99, rate: 28 },
            { level: 2, min: 146, max: 155.99, rate: 30 },
            { level: 3, min: 156, max: 999, rate: 33 },
          ]}
          style={{ backgroundColor: colors.concrete, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />

      <TransitionSeries.Sequence name="Money" durationInFrames={5 * fps}>
        <Money
          label="Заробіток за жовтень"
          amount={5073}
          currency="PLN"
          facts={[
            { label: "Нічні години", value: "16 год", tone: "night" },
            { label: "Надгодини", value: "+6 год", tone: "signal" },
            { label: "Поточний поріг", value: "3", tone: "plain" },
          ]}
          style={{ backgroundColor: colors.concrete, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />

      <TransitionSeries.Sequence name="Call to action" durationInFrames={4 * fps}>
        <CallToAction
          brand="Wydajnik"
          tagline="Видайність і заробіток — після кожної зміни"
          badge="Безкоштовно"
          style={{ backgroundColor: colors.graphite, justifyContent: "center", alignItems: "center" }}
        />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
