export type OrderStatus = 'NEW' | 'PREP' | 'READY' | 'COLLECTED' | 'OUT_FOR_DELIVERY';

export type Order = {
  id: string;
  customerName: string;
  itemName: string;
  quantity: number;
  requestedSlot: string;
  status: OrderStatus;
  estimatedMins: number;
  actualMins?: number | null;
  createdAt: string;
  updatedAt: string;
};
