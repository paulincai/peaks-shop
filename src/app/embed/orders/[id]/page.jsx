import { notFound } from "next/navigation";
import { OrderDetailsPageView } from "pages-sections/customer-dashboard/orders/page-view";

// API FUNCTIONS
import api from "utils/__api__/orders";

export async function generateMetadata({
  params
}) {
  const {
    id
  } = await params;
  const order = await api.getOrder(id);
  if (!order) notFound();
  return {
    title: order.id
  };
}

export default async function OrderDetails({
  params
}) {
  const {
    id
  } = await params;
  const order = await api.getOrder(id);
  if (!order) notFound();
  return <OrderDetailsPageView order={order} />;
}
