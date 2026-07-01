// Main order lifecycle statuses — these must remain visible across the
// entire application per the SEAPEDIA business rules.
const ORDER_STATUS = {
  SEDANG_DIKEMAS: 'SEDANG_DIKEMAS', // order created, awaiting seller processing
  MENUNGGU_PENGIRIM: 'MENUNGGU_PENGIRIM', // seller processed, awaiting a driver
  SEDANG_DIKIRIM: 'SEDANG_DIKIRIM', // driver has taken the job
  PESANAN_SELESAI: 'PESANAN_SELESAI', // driver confirmed delivery complete
  DIKEMBALIKAN: 'DIKEMBALIKAN', // overdue → auto return / refund
};

module.exports = { ORDER_STATUS };
