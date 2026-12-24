import { loadFont as loadOnest } from "@remotion/google-fonts/Onest";
import { loadFont as loadUnbounded } from "@remotion/google-fonts/Unbounded";

const onest = loadOnest("normal", {
  weights: ["400", "600", "700"],
  subsets: ["cyrillic", "latin", "latin-ext"],
});

const unbounded = loadUnbounded("normal", {
  weights: ["700"],
  subsets: ["cyrillic", "latin", "latin-ext"],
});

export const fonts = {
  sans: onest.fontFamily,
  display: unbounded.fontFamily,
};

export const colors = {
  concrete: "#E3E5E1",
  concreteDeep: "#D5D8D2",
  label: "#FAFAF7",
  graphite: "#22262A",
  graphiteSoft: "#5A6066",
  hivis: "#F2C200",
  night: "#353A6E",
  signal: "#C4392D",
};

export const SAFE_X = 80;
