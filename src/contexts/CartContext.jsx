"use client";

import { createContext, useMemo, useReducer } from "react";

import { cartLineKey } from "lib/cart";

// =================================================================================

// =================================================================================

// The storefront catalogue is inventory-backed, so the cart starts empty: seeded
// demo lines carry no size and would be rejected at checkout.
const INITIAL_CART = [];

const INITIAL_STATE = {
  cart: INITIAL_CART,
};

// ==============================================================

// ==============================================================

export const CartContext = createContext({});
const reducer = (state, action) => {
  switch (action.type) {
    case "CHANGE_CART_AMOUNT":
      let cartList = state.cart;
      let cartItem = action.payload;
      let lineKey = cartLineKey(cartItem);
      let existIndex = cartList.findIndex(
        (item) => cartLineKey(item) === lineKey,
      );

      // REMOVE ITEM IF QUANTITY IS LESS THAN 1
      if (cartItem.qty < 1) {
        const updatedCart = cartList.filter(
          (item) => cartLineKey(item) !== lineKey,
        );
        return {
          ...state,
          cart: updatedCart,
        };
      }

      // IF THE SAME PRODUCT/SIZE/COLOR ALREADY EXISTS IN CART
      if (existIndex > -1) {
        const updatedCart = [...cartList];
        updatedCart[existIndex].qty = cartItem.qty;
        return {
          ...state,
          cart: updatedCart,
        };
      }
      return {
        ...state,
        cart: [...cartList, cartItem],
      };
    default: {
      return state;
    }
  }
};
export default function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const contextValue = useMemo(
    () => ({
      state,
      dispatch,
    }),
    [state, dispatch],
  );
  return (
    <CartContext.Provider value={contextValue}>{children}</CartContext.Provider>
  );
}
