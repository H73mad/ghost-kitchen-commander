import { Router } from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import type { Server } from 'socket.io';

const createOrderSchema = z.object({
  customerName: z.string().min(2),
  itemName: z.string().min(2),
  quantity: z.number().int().positive(),
  requestedSlot: z.string().datetime(),
  estimatedMins: z.number().int().positive()
});

const updateStatusSchema = z.object({
  status: z.enum(['NEW', 'PREP', 'READY', 'COLLECTED', 'OUT_FOR_DELIVERY'])
});

export function buildOrdersRouter(io: Server) {
  const router = Router();

  router.get('/', async (_, res) => {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ orders });
  });

  router.post('/', async (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const order = await prisma.order.create({
      data: {
        ...parsed.data,
        requestedSlot: new Date(parsed.data.requestedSlot)
      }
    });

    io.emit('order.created', order);
    return res.status(201).json(order);
  });

  router.patch('/:id/status', async (req, res) => {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status }
    });

    await prisma.kitchenEvent.create({
      data: {
        orderId: order.id,
        eventType: `STATUS_${order.status}`,
        actorName: 'system'
      }
    });

    io.emit('order.status.updated', order);
    return res.json(order);
  });

  return router;
}
