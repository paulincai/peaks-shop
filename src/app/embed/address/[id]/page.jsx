import { notFound } from "next/navigation";
import { AddressDetailsPageView } from "pages-sections/customer-dashboard/address/page-view";

// API FUNCTIONS
import api from "utils/__api__/address";

export async function generateMetadata({
  params
}) {
  const {
    id
  } = await params;
  const address = await api.getAddress(id);
  if (!address) notFound();
  return {
    title: address.name || address.title || "Address"
  };
}

export default async function AddressDetails({
  params
}) {
  const {
    id
  } = await params;
  const address = await api.getAddress(id);
  if (!address) notFound();
  return <AddressDetailsPageView address={address} />;
}
