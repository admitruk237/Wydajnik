import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useVideoConfig } from "remotion";
import { LogScene, MonthScene, OutroScene, PlanScene, ProductivityScene, QuestionScene } from "./scenes";

const TRANSITION = linearTiming({ durationInFrames: 12 });

export const PortfolioPromo = () => {
  const { fps } = useVideoConfig();

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Question" durationInFrames={3 * fps}>
        <QuestionScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={TRANSITION} />
      <TransitionSeries.Sequence name="Log" durationInFrames={4.4 * fps}>
        <LogScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={TRANSITION} />
      <TransitionSeries.Sequence name="Productivity" durationInFrames={5 * fps}>
        <ProductivityScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={TRANSITION} />
      <TransitionSeries.Sequence name="Month" durationInFrames={5 * fps}>
        <MonthScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={TRANSITION} />
      <TransitionSeries.Sequence name="Plan" durationInFrames={4.4 * fps}>
        <PlanScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={TRANSITION} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={3.6 * fps}>
        <OutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
