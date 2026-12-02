import { customers } from "./customers";
import { earningHistory } from "./earning-history";
import { orders } from "./orders";
import { payoutRequests } from "./payout-requests";
import { products } from "./products";
import { sellers } from "./sellers";

const sum = (values) => values.reduce((total, value) => total + value, 0);

export const platformSummary = {
  totalSellers: sellers.length,
  totalCustomers: customers.length,
  activeProducts: products.filter((product) => product.published).length,
  totalProducts: products.length,
  pendingPayouts: payoutRequests.filter(
    (request) => request.status === "Processing",
  ).length,
  grossSales: sum(orders.map((order) => order.totalPrice)),
  commissionEarned: sum(
    earningHistory.map((entry) => entry.adminCommission || 0),
  ),
  topSellers: sellers.slice(0, 5).map((seller) => ({
    name: seller.name,
    shopName: seller.shopName,
    plan: seller.package,
    balance: seller.balance,
    image: seller.image,
  })),
  recentPayouts: payoutRequests.slice(0, 5).map((request) => ({
    seller: request.seller,
    shopName: request.shopName,
    amount: request.requestAmount,
    status: request.status,
  })),
};
