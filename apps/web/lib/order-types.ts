export type OrderStatus = 'NEW' | 'PREP' | 'READY' | 'COLLECTED' | 'OUT_FOR_DELIVERY';

export type Order = {
  id: string;
  customerName: string;
  itemName: string;
  quantity: number;
  status: OrderStatus;
  requestedSlot: string;
  estimatedMins: number;
  createdAt: string;
};