import { Public_Sans } from "next/font/google";

// Kept out of app/layout.jsx so the client-side theme modules can import the
// font without pulling the server layout (and its metadata exports) into the
// client graph through a circular dependency.
export const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});
