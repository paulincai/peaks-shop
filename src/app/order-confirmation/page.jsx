import { OrderConfirmationPageView } from "pages-sections/order-confirmation";

export const metadata = {
  title: "Order Confirmation",
  robots: { index: false, follow: false },
};

export default function OrderConfirmation() {
  return <OrderConfirmationPageView />;
}
