import { Public_Sans } from "next/font/google";
export const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"]
});
import "overlayscrollbars/overlayscrollbars.css";

// SLICK CAROUSEL CSS
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

// PEAKS SPORTS BRAND TYPOGRAPHY
import "styles/peaks-brand.css";


// THEME PROVIDER
import ThemeProvider from "theme/theme-provider";

// PRODUCT CART PROVIDER
import CartProvider from "contexts/CartContext";

// SITE SETTINGS PROVIDER
import SettingsProvider from "contexts/SettingContext";

// GLOBAL CUSTOM COMPONENTS
import RTL from "components/rtl";
import ProgressBar from "components/progress";


// IMPORT i18n SUPPORT FILE
import "i18n";
export default function RootLayout({ children, modal }) {
  return <html lang="en" suppressHydrationWarning>
      <body id="body">
        <CartProvider>
          <SettingsProvider>
            <ThemeProvider>
              <ProgressBar />
              <RTL>
                {modal}
                {children}
              </RTL>
            </ThemeProvider>
          </SettingsProvider>
        </CartProvider>
      </body>
    </html>;
}
