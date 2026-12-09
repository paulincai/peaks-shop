import { PaymentMethodsPageView } from "pages-sections/customer-dashboard/payment-methods/page-view";

// API FUNCTIONS
import api from "utils/__api__/payments";

export const metadata = {
  title: "Payment Methods"
};

export default async function PaymentMethods({
  searchParams
}) {
  const {
    page
  } = await searchParams;
  const data = await api.getPayments(+page || 1);
  return <PaymentMethodsPageView payments={data.payments} totalPages={data.totalPages} page={data.page} />;
}
