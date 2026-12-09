import { AddressPageView } from "pages-sections/customer-dashboard/address/page-view";

// API FUNCTIONS
import api from "utils/__api__/address";

export const metadata = {
  title: "Address"
};

export default async function Address({
  searchParams
}) {
  const {
    page
  } = await searchParams;
  const data = await api.getAddressList(+page || 1);
  return <AddressPageView addressList={data.addressList} totalPages={data.totalPages} page={data.page} />;
}
