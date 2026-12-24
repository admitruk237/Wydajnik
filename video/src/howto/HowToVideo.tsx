import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useVideoConfig } from "remotion";
import { howToCopy, type HowToLang } from "./copy";
import { ChooseScene, EntryScene, FinalScene, ResultScene, ScheduleScene } from "./scenes";
import { DayOffScene, DefaultsScene, MoneyScene } from "./extraScenes";

type Props = {
  readonly lang: HowToLang;
};

export const HowToVideo = ({ lang }: Props) => {
  const { fps } = useVideoConfig();
  const copy = howToCopy[lang];

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Choose" durationInFrames={3.6 * fps}>
        <ChooseScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Defaults" durationInFrames={3.8 * fps}>
        <DefaultsScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Entry" durationInFrames={4.2 * fps}>
        <EntryScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Result" durationInFrames={4.4 * fps}>
        <ResultScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Money" durationInFrames={4 * fps}>
        <MoneyScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Schedule" durationInFrames={4.4 * fps}>
        <ScheduleScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 12 })}
      />
      <TransitionSeries.Sequence name="Day off" durationInFrames={3.8 * fps}>
        <DayOffScene copy={copy} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />
      <TransitionSeries.Sequence name="Final" durationInFrames={2.6 * fps}>
        <FinalScene copy={copy} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
