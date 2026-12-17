import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../data/mockProducts';

export const formatPrice = (price) => {
  if (price === undefined || price === null) return '₹0.00';
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(price);
};

export const calculateCartTotals = (cartItems = []) => {
  const subtotal = cartItems.reduce((acc, item) => acc + (Number(item.price) * Number(item.quantity)), 0);
  const delivery = cartItems.length === 0 ? 0 : (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE);
  const total = subtotal + delivery;
  return { subtotal, delivery, total };
};
