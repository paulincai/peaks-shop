export const USER_TYPES = {
  PLATFORM_ADMIN: "platform_admin",
  VENDOR_ADMIN: "vendor_admin",
  CUSTOMER: "customer",
};

export const USER_ROLES = [
  USER_TYPES.PLATFORM_ADMIN,
  USER_TYPES.VENDOR_ADMIN,
  USER_TYPES.CUSTOMER,
];

// A user's global role never changes to a shop role: every non-platform-admin is
// a customer who may own shops or be added to shops. These roles only describe a
// user's relationship to one specific shop (see models/Shop.model.js).
export const SHOP_MEMBER_ROLES = {
  OWNER: "owner",
  ADMIN: "admin",
  STAFF: "staff",
};

export function getUserType(session) {
  if (!session) return null;

  if (session.role === USER_TYPES.PLATFORM_ADMIN) {
    return USER_TYPES.PLATFORM_ADMIN;
  }

  if (session.role === USER_TYPES.VENDOR_ADMIN) {
    return USER_TYPES.VENDOR_ADMIN;
  }

  return USER_TYPES.CUSTOMER;
}

export function isPlatformAdmin(session) {
  return getUserType(session) === USER_TYPES.PLATFORM_ADMIN;
}
