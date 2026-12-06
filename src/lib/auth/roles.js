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

export function isVendorAdmin(session) {
  return getUserType(session) === USER_TYPES.VENDOR_ADMIN;
}
