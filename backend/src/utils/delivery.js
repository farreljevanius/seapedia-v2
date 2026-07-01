const DELIVERY_FEES = {
  INSTANT: 25000,
  NEXT_DAY: 15000,
  REGULAR: 8000,
};

// SLA in days – used for due-date and overdue calculation
const DELIVERY_SLA_DAYS = {
  INSTANT: 1,
  NEXT_DAY: 2,
  REGULAR: 5,
};

// Driver earns 80% of the delivery fee
const DRIVER_EARNING_RATIO = 0.8;

function getDeliveryFee(method) {
  return DELIVERY_FEES[method] ?? DELIVERY_FEES.REGULAR;
}

function getSLADays(method) {
  return DELIVERY_SLA_DAYS[method] ?? DELIVERY_SLA_DAYS.REGULAR;
}

function getDueDate(method, fromDate = new Date()) {
  const days = getSLADays(method);
  const due = new Date(fromDate);
  due.setDate(due.getDate() + days);
  return due;
}

function getDriverEarning(deliveryFee) {
  return Math.round(deliveryFee * DRIVER_EARNING_RATIO);
}

/**
 * Calculate all order pricing components.
 * 
 * Formula:
 *   subtotal       = sum(price × qty)
 *   discount       = voucher + promo discount (capped at subtotal)
 *   afterDiscount  = subtotal - discount
 *   tax (PPN 12%)  = afterDiscount × 0.12
 *   deliveryFee    = based on method
 *   total          = afterDiscount + tax + deliveryFee
 */
function calculateOrderPricing(items, deliveryMethod, voucher, promo) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let voucherDiscount = 0;
  if (voucher) {
    voucherDiscount =
      voucher.type === 'PERCENTAGE'
        ? (subtotal * voucher.discount) / 100
        : voucher.discount;
    voucherDiscount = Math.min(voucherDiscount, subtotal);
  }

  const afterVoucher = subtotal - voucherDiscount;

  let promoDiscount = 0;
  if (promo) {
    promoDiscount =
      promo.type === 'PERCENTAGE'
        ? (afterVoucher * promo.discount) / 100
        : promo.discount;
    promoDiscount = Math.min(promoDiscount, afterVoucher);
  }

  const discount = voucherDiscount + promoDiscount;
  const afterDiscount = subtotal - discount;
  const tax = Math.round(afterDiscount * 0.12);
  const deliveryFee = getDeliveryFee(deliveryMethod);
  const total = afterDiscount + tax + deliveryFee;

  return {
    subtotal: Math.round(subtotal),
    discount: Math.round(discount),
    tax,
    deliveryFee,
    total: Math.round(total),
    afterDiscount: Math.round(afterDiscount),
    voucherDiscount: Math.round(voucherDiscount),
    promoDiscount: Math.round(promoDiscount),
  };
}

module.exports = {
  getDeliveryFee,
  getSLADays,
  getDueDate,
  getDriverEarning,
  calculateOrderPricing,
  DELIVERY_FEES,
  DELIVERY_SLA_DAYS,
};
