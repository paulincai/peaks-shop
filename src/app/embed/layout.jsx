import ShopLayout3 from "components/layouts/shop-layout-3";

// GLOBAL CUSTOM CONTEXT
import { EmbedProvider } from "contexts/EmbedContext";

// CUSTOM DATA
import embedNavigation from "data/embedNavigation";

// API FUNCTIONS
import api from "utils/__api__/layout";

// Layout for the embeddable shop that can be loaded in an iframe on an
// external website. It reuses the standard shop chrome but removes the
// footer, hides the top bar and mobile bottom bar, and restricts the top
// menu to Account and Support only. The intercepted mini-cart drawer is
// rendered from the local @modal slot so the embedded page stays visible
// behind it.
// These routes are private or duplicate the storefront chrome; never index them.
export const metadata = { robots: { index: false, follow: false } };

export default async function EmbedLayout({
  children,
  modal
}) {
  const data = await api.getLayoutData();
  return <EmbedProvider basePath="/embed">
      <ShopLayout3 data={data} navigation={embedNavigation} showFooter={false} showTopbar={false} showMobileMenu={false} showLogo={false}>
        {modal}
        {children}
      </ShopLayout3>
    </EmbedProvider>;
}
