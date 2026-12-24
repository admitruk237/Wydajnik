import { Composition, Folder } from "remotion";
import { HowToVideo } from "./howto/HowToVideo";
import { PortfolioPromo } from "./portfolio/PortfolioPromo";
import { WydajnikPromo } from "./WydajnikPromo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WydajnikPromo"
        component={WydajnikPromo}
        durationInFrames={756}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PortfolioPromo"
        component={PortfolioPromo}
        durationInFrames={702}
        fps={30}
        width={1920}
        height={864}
      />
      <Folder name="HowTo">
        <Composition
          id="HowTo-uk"
          component={HowToVideo}
          durationInFrames={842}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ lang: "uk" as const }}
        />
        <Composition
          id="HowTo-en"
          component={HowToVideo}
          durationInFrames={842}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ lang: "en" as const }}
        />
        <Composition
          id="HowTo-pl"
          component={HowToVideo}
          durationInFrames={842}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ lang: "pl" as const }}
        />
        <Composition
          id="HowTo-ro"
          component={HowToVideo}
          durationInFrames={842}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ lang: "ro" as const }}
        />
      </Folder>
    </>
  );
};
