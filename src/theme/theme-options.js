import { components } from "./components";
import { typography } from "./typography";
import { primary, themeColors } from "./theme-colors";
const breakpoints = {
  values: {
    xs: 0,
    sm: 600,
    md: 960,
    lg: 1280,
    xl: 1600,
    xxl: 1920,
  },
};

/*
THIS PROJECT SHIPS WITH THE FASHION-3 STORE THEME ONLY.
*/
const themeOptionsList = {
  DEFAULT: {
    typography,
    components,
    breakpoints,
    palette: {
      primary: {
        ...primary,
      },
      ...themeColors,
    },
  },
};
export default function themeOptions() {
  return themeOptionsList.DEFAULT;
}
