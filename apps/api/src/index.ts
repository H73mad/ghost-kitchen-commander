import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import http from 'node:http';
import { Server } from 'socket.io';
import { buildOrdersRouter } from './orders.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*'
  }
});

app.use(cors());
app.use(express.json());

app.get('/health', (_, res) => {
  res.json({ status: 'ok', service: 'ghost-kitchen-api' });
});

app.use('/orders', buildOrdersRouter(io));

const port = Number(process.env.API_PORT ?? 4000);
server.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
