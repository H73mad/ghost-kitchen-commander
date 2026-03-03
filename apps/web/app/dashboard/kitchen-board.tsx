'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { io } from 'socket.io-client';
import type { Order, OrderStatus } from '../../lib/order-types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const STATUSES: OrderStatus[] = ['NEW', 'PREP', 'READY', 'COLLECTED', 'OUT_FOR_DELIVERY'];
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  NEW: 'PREP',
  PREP: 'READY',
  READY: 'COLLECTED',
  COLLECTED: 'OUT_FOR_DELIVERY'
};

type TimingLabel = 'Quick' | 'Steady' | 'Slow';

type CreateOrderPayload = {
  customerName: string;
  itemName: string;
  quantity: number;
  requestedSlot: string;
  estimatedMins: number;
};

type MenuItem = {
  id: string;
  name: string;
  category:
    | 'Pizza'
    | 'Pasta'
    | 'Drinks'
    | 'Burgers'
    | 'Sides'
    | 'Dessert'
    | 'Rice & Bowls'
    | 'Grill'
    | 'Flatbreads'
    | 'Curries';
  cuisine: string;
  timingLabel: TimingLabel;
  estimatedMins: number;
  price: number;
  image: string;
  isHouseSpecial: boolean;
};

type MenuForm = {
  name: string;
  category: MenuItem['category'];
  cuisine: string;
  timingLabel: TimingLabel;
  price: number;
  image: string;
};

type ServicePartner = {
  id: string;
  name: string;
  type: 'Delivery' | 'Ordering';
  contact: string;
  active: boolean;
};

type CommsMessage = {
  id: string;
  channel: string;
  text: string;
  timestamp: string;
};

const DEMO_NAMES = ['Ava', 'Noah', 'Mia', 'Leo', 'Sana', 'Ibrahim', 'Ethan'];
const ORDER_CHANNELS = ['Walk-in', 'Kitchen App', 'Instagram DMs', 'WhatsApp', 'Phone'] as const;
const MENU_CATEGORIES: Array<MenuItem['category']> = [
  'Pizza',
  'Pasta',
  'Drinks',
  'Burgers',
  'Sides',
  'Dessert',
  'Rice & Bowls',
  'Grill',
  'Flatbreads',
  'Curries'
];
const CUISINE_FOLDERS = [
  'Italian',
  'Korean',
  'British',
  'Indian',
  'Spanish',
  'Greek',
  'Turkish',
  'Japanese',
  'Chinese',
  'Thai',
  'Vietnamese',
  'French',
  'Mexican',
  'Lebanese',
  'Moroccan',
  'German',
  'Brazilian',
  'Ethiopian',
  'Caribbean',
  'American'
] as const;
const STORAGE_KEYS = {
  menuItems: 'gkc.menuItems.v2',
  partners: 'gkc.partners.v1',
  messages: 'gkc.messages.v1',
  rushMode: 'gkc.rushMode.v1'
} as const;

const PREMADE_MENU: MenuItem[] = [
  { id: 'margherita-pizza', name: 'Margherita Pizza', category: 'Pizza', cuisine: 'Italian', timingLabel: 'Slow', estimatedMins: 18, price: 11.5, image: '/menu/sunrise-pizza.svg', isHouseSpecial: true },
  { id: 'penne-arrabbiata', name: 'Penne Arrabbiata', category: 'Pasta', cuisine: 'Italian', timingLabel: 'Steady', estimatedMins: 14, price: 10.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'bibimbap-bowl', name: 'Bibimbap Bowl', category: 'Rice & Bowls', cuisine: 'Korean', timingLabel: 'Steady', estimatedMins: 14, price: 12, image: '/menu/garden-pasta.svg', isHouseSpecial: true },
  { id: 'tteokbokki', name: 'Tteokbokki', category: 'Sides', cuisine: 'Korean', timingLabel: 'Quick', estimatedMins: 9, price: 7.5, image: '/menu/blush-boba.svg', isHouseSpecial: false },

  { id: 'fish-and-chips', name: 'Fish and Chips', category: 'Sides', cuisine: 'British', timingLabel: 'Steady', estimatedMins: 15, price: 12, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'steak-ale-pie', name: 'Steak and Ale Pie', category: 'Grill', cuisine: 'British', timingLabel: 'Slow', estimatedMins: 19, price: 12.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'butter-chicken', name: 'Butter Chicken Curry', category: 'Curries', cuisine: 'Indian', timingLabel: 'Slow', estimatedMins: 19, price: 12, image: '/menu/garden-pasta.svg', isHouseSpecial: true },
  { id: 'chana-masala', name: 'Chana Masala', category: 'Curries', cuisine: 'Indian', timingLabel: 'Steady', estimatedMins: 15, price: 10.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'seafood-paella', name: 'Seafood Paella', category: 'Rice & Bowls', cuisine: 'Spanish', timingLabel: 'Slow', estimatedMins: 21, price: 14, image: '/menu/garden-pasta.svg', isHouseSpecial: true },
  { id: 'chicken-croquetas', name: 'Chicken Croquetas', category: 'Sides', cuisine: 'Spanish', timingLabel: 'Quick', estimatedMins: 8, price: 6.5, image: '/menu/blush-boba.svg', isHouseSpecial: false },

  { id: 'chicken-souvlaki', name: 'Chicken Souvlaki', category: 'Grill', cuisine: 'Greek', timingLabel: 'Steady', estimatedMins: 14, price: 12, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'spinach-feta-pita', name: 'Spinach and Feta Pita', category: 'Flatbreads', cuisine: 'Greek', timingLabel: 'Steady', estimatedMins: 12, price: 10, image: '/menu/sunrise-pizza.svg', isHouseSpecial: false },

  { id: 'adana-kebab-wrap', name: 'Adana Kebab Wrap', category: 'Flatbreads', cuisine: 'Turkish', timingLabel: 'Steady', estimatedMins: 13, price: 11, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'izmir-kofte', name: 'Izmir Kofte', category: 'Grill', cuisine: 'Turkish', timingLabel: 'Steady', estimatedMins: 14, price: 11.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'chicken-katsu-curry', name: 'Chicken Katsu Curry', category: 'Curries', cuisine: 'Japanese', timingLabel: 'Slow', estimatedMins: 17, price: 12.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'teriyaki-rice-bowl', name: 'Teriyaki Rice Bowl', category: 'Rice & Bowls', cuisine: 'Japanese', timingLabel: 'Steady', estimatedMins: 13, price: 11.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'kung-pao-chicken', name: 'Kung Pao Chicken', category: 'Rice & Bowls', cuisine: 'Chinese', timingLabel: 'Steady', estimatedMins: 14, price: 11.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'mapo-tofu-rice', name: 'Mapo Tofu Rice', category: 'Rice & Bowls', cuisine: 'Chinese', timingLabel: 'Steady', estimatedMins: 13, price: 10.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'pad-thai', name: 'Pad Thai', category: 'Pasta', cuisine: 'Thai', timingLabel: 'Steady', estimatedMins: 13, price: 11, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'green-curry-bowl', name: 'Green Curry Bowl', category: 'Curries', cuisine: 'Thai', timingLabel: 'Steady', estimatedMins: 15, price: 11.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'pho-beef-bowl', name: 'Pho Beef Bowl', category: 'Rice & Bowls', cuisine: 'Vietnamese', timingLabel: 'Steady', estimatedMins: 15, price: 11, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'lemongrass-chicken-rice', name: 'Lemongrass Chicken Rice', category: 'Rice & Bowls', cuisine: 'Vietnamese', timingLabel: 'Steady', estimatedMins: 14, price: 11, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'ratatouille-pasta-bake', name: 'Ratatouille Pasta Bake', category: 'Pasta', cuisine: 'French', timingLabel: 'Steady', estimatedMins: 14, price: 11, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'creme-brulee', name: 'Creme Brulee', category: 'Dessert', cuisine: 'French', timingLabel: 'Quick', estimatedMins: 6, price: 6, image: '/menu/blush-boba.svg', isHouseSpecial: false },

  { id: 'beef-burrito-bowl', name: 'Beef Burrito Bowl', category: 'Rice & Bowls', cuisine: 'Mexican', timingLabel: 'Steady', estimatedMins: 14, price: 11.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'chicken-quesadilla', name: 'Chicken Quesadilla', category: 'Flatbreads', cuisine: 'Mexican', timingLabel: 'Steady', estimatedMins: 12, price: 10.5, image: '/menu/sunrise-pizza.svg', isHouseSpecial: false },

  { id: 'chicken-shawarma-plate', name: 'Chicken Shawarma Plate', category: 'Grill', cuisine: 'Lebanese', timingLabel: 'Steady', estimatedMins: 14, price: 12, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'falafel-wrap', name: 'Falafel Wrap', category: 'Flatbreads', cuisine: 'Lebanese', timingLabel: 'Steady', estimatedMins: 11, price: 9.5, image: '/menu/sunrise-pizza.svg', isHouseSpecial: false },

  { id: 'lamb-tagine', name: 'Lamb Tagine', category: 'Curries', cuisine: 'Moroccan', timingLabel: 'Slow', estimatedMins: 20, price: 13, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'chermoula-fish', name: 'Chermoula Fish Plate', category: 'Grill', cuisine: 'Moroccan', timingLabel: 'Steady', estimatedMins: 15, price: 12.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'bratwurst-platter', name: 'Bratwurst Platter', category: 'Grill', cuisine: 'German', timingLabel: 'Steady', estimatedMins: 13, price: 11, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'schnitzel-burger', name: 'Schnitzel Burger', category: 'Burgers', cuisine: 'German', timingLabel: 'Steady', estimatedMins: 12, price: 11, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'feijoada-bowl', name: 'Feijoada Bowl', category: 'Rice & Bowls', cuisine: 'Brazilian', timingLabel: 'Slow', estimatedMins: 18, price: 12, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'picanha-grill-plate', name: 'Picanha Grill Plate', category: 'Grill', cuisine: 'Brazilian', timingLabel: 'Steady', estimatedMins: 15, price: 12.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'doro-wat', name: 'Doro Wat', category: 'Curries', cuisine: 'Ethiopian', timingLabel: 'Slow', estimatedMins: 18, price: 12, image: '/menu/garden-pasta.svg', isHouseSpecial: false },
  { id: 'misir-wat-bowl', name: 'Misir Wat Bowl', category: 'Rice & Bowls', cuisine: 'Ethiopian', timingLabel: 'Steady', estimatedMins: 14, price: 10.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'jerk-chicken-plate', name: 'Jerk Chicken Plate', category: 'Grill', cuisine: 'Caribbean', timingLabel: 'Steady', estimatedMins: 15, price: 12, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'curry-goat-bowl', name: 'Curry Goat Bowl', category: 'Curries', cuisine: 'Caribbean', timingLabel: 'Slow', estimatedMins: 18, price: 12.5, image: '/menu/garden-pasta.svg', isHouseSpecial: false },

  { id: 'smoked-beef-burger', name: 'Smoked Beef Burger', category: 'Burgers', cuisine: 'American', timingLabel: 'Steady', estimatedMins: 12, price: 11.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },
  { id: 'buffalo-wings', name: 'Buffalo Wings', category: 'Sides', cuisine: 'American', timingLabel: 'Quick', estimatedMins: 9, price: 8.5, image: '/menu/cosy-burger.svg', isHouseSpecial: false },

  { id: 'iced-latte', name: 'Iced Latte', category: 'Drinks', cuisine: 'Italian', timingLabel: 'Quick', estimatedMins: 6, price: 4.5, image: '/menu/blush-boba.svg', isHouseSpecial: false },
  { id: 'thai-milk-tea', name: 'Thai Milk Tea', category: 'Drinks', cuisine: 'Thai', timingLabel: 'Quick', estimatedMins: 5, price: 4, image: '/menu/blush-boba.svg', isHouseSpecial: false },
  { id: 'sticky-toffee-pudding', name: 'Sticky Toffee Pudding', category: 'Dessert', cuisine: 'British', timingLabel: 'Quick', estimatedMins: 6, price: 5.5, image: '/menu/blush-boba.svg', isHouseSpecial: false },
  { id: 'baklava', name: 'Baklava', category: 'Dessert', cuisine: 'Turkish', timingLabel: 'Quick', estimatedMins: 5, price: 5.5, image: '/menu/blush-boba.svg', isHouseSpecial: false }
];

const DEFAULT_PARTNERS: ServicePartner[] = [
  { id: 'uber-eats', name: 'Uber Eats', type: 'Delivery', contact: 'ops@ubereats.local', active: true },
  { id: 'deliveroo', name: 'Deliveroo', type: 'Delivery', contact: 'dispatch@deliveroo.local', active: false },
  { id: 'foodpanda', name: 'Foodpanda', type: 'Delivery', contact: 'riders@foodpanda.local', active: true },
  { id: 'website', name: 'Kitchen Website', type: 'Ordering', contact: 'site-orders@kitchen.local', active: true },
  { id: 'instagram', name: 'Instagram Shop', type: 'Ordering', contact: '@ghostkitchen', active: true }
];

function groupByStatus(orders: Order[]) {
  return STATUSES.reduce<Record<OrderStatus, Order[]>>(
    (accumulator, status) => {
      accumulator[status] = orders.filter((order) => order.status === status);
      return accumulator;
    },
    {
      NEW: [],
      PREP: [],
      READY: [],
      COLLECTED: [],
      OUT_FOR_DELIVERY: []
    }
  );
}

async function fetchOrders() {
  const response = await fetch(`${API_URL}/orders`, { cache: 'no-store' });
  const data = await response.json();
  return data.orders as Order[];
}

function getLocalDatetime(minutesFromNow: number) {
  const date = new Date(Date.now() + minutesFromNow * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatStatus(status: OrderStatus) {
  return status.replaceAll('_', ' ');
}

function getTimingLabel(estimatedMins: number): TimingLabel {
  if (estimatedMins <= 9) {
    return 'Quick';
  }
  if (estimatedMins <= 16) {
    return 'Steady';
  }
  return 'Slow';
}

export function KitchenBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rushMode, setRushMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [formError, setFormError] = useState('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>(PREMADE_MENU);
  const [menuFilter, setMenuFilter] = useState<'ALL' | MenuItem['category']>('ALL');
  const [cuisineFolder, setCuisineFolder] = useState<'ALL' | string>('ALL');
  const [menuForm, setMenuForm] = useState<MenuForm>({
    name: '',
    category: 'Sides',
    cuisine: 'Italian',
    timingLabel: 'Steady',
    price: 8,
    image: '/menu/garden-pasta.svg'
  });
  const [partners, setPartners] = useState<ServicePartner[]>(DEFAULT_PARTNERS);
  const [broadcastText, setBroadcastText] = useState('');
  const [messages, setMessages] = useState<CommsMessage[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState(PREMADE_MENU[0].id);
  const [syncStatus, setSyncStatus] = useState<'online' | 'offline' | 'syncing'>('syncing');
  const [lastUpdated, setLastUpdated] = useState('—');
  const [boardNotice, setBoardNotice] = useState('');
  const [form, setForm] = useState<CreateOrderPayload>({
    customerName: '',
    itemName: PREMADE_MENU[0].name,
    quantity: 1,
    requestedSlot: getLocalDatetime(30),
    estimatedMins: PREMADE_MENU[0].estimatedMins
  });

  async function refreshOrders() {
    setSyncStatus('syncing');
    try {
      const refreshed = await fetchOrders();
      setOrders(refreshed);
      setSyncStatus('online');
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setBoardNotice('');
    } catch {
      setSyncStatus('offline');
      setBoardNotice('Live updates paused: unable to reach API. Retry when connection is restored.');
    }
  }

  useEffect(() => {
    void refreshOrders().finally(() => setLoading(false));

    const socket = io(API_URL);
    socket.on('connect', () => {
      setSyncStatus('online');
    });
    socket.on('disconnect', () => {
      setSyncStatus('offline');
    });
    socket.on('connect_error', () => {
      setSyncStatus('offline');
    });
    socket.on('order.created', () => {
      void refreshOrders();
    });
    socket.on('order.status.updated', () => {
      void refreshOrders();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const savedMenu = window.localStorage.getItem(STORAGE_KEYS.menuItems);
      const savedPartners = window.localStorage.getItem(STORAGE_KEYS.partners);
      const savedMessages = window.localStorage.getItem(STORAGE_KEYS.messages);
      const savedRushMode = window.localStorage.getItem(STORAGE_KEYS.rushMode);

      if (savedMenu) {
        const parsedMenu = JSON.parse(savedMenu) as MenuItem[];
        if (Array.isArray(parsedMenu) && parsedMenu.length > 0) {
          setMenuItems(parsedMenu);
          setSelectedMenuId(parsedMenu[0].id);
          setForm((current) => ({ ...current, itemName: parsedMenu[0].name, estimatedMins: parsedMenu[0].estimatedMins }));
        }
      }
      if (savedPartners) {
        const parsedPartners = JSON.parse(savedPartners) as ServicePartner[];
        if (Array.isArray(parsedPartners) && parsedPartners.length > 0) {
          setPartners(parsedPartners);
        }
      }
      if (savedMessages) {
        const parsedMessages = JSON.parse(savedMessages) as CommsMessage[];
        if (Array.isArray(parsedMessages)) {
          setMessages(parsedMessages.slice(0, 8));
        }
      }
      if (savedRushMode) {
        setRushMode(savedRushMode === 'true');
      }
    } catch {
      setBoardNotice('Some local settings could not be loaded and were reset.');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEYS.menuItems, JSON.stringify(menuItems));
  }, [menuItems]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEYS.partners, JSON.stringify(partners));
  }, [partners]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEYS.rushMode, String(rushMode));
  }, [rushMode]);

  useEffect(() => {
    if (menuItems.length === 0) {
      return;
    }
    if (!menuItems.some((item) => item.id === selectedMenuId)) {
      const fallback = menuItems[0];
      setSelectedMenuId(fallback.id);
      setForm((current) => ({ ...current, itemName: fallback.name, estimatedMins: fallback.estimatedMins }));
    }
  }, [menuItems, selectedMenuId]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        query.length === 0 ||
        order.customerName.toLowerCase().includes(query) ||
        order.itemName.toLowerCase().includes(query);
      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const columns = useMemo(() => groupByStatus(filteredOrders), [filteredOrders]);

  const visibleMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory = menuFilter === 'ALL' || item.category === menuFilter;
      const matchesCuisine = cuisineFolder === 'ALL' || item.cuisine === cuisineFolder;
      return matchesCategory && matchesCuisine;
    });
  }, [menuItems, menuFilter, cuisineFolder]);

  const menuByCuisine = useMemo(() => {
    const grouped = visibleMenu.reduce<Record<string, MenuItem[]>>((accumulator, item) => {
      if (!accumulator[item.cuisine]) {
        accumulator[item.cuisine] = [];
      }
      accumulator[item.cuisine].push(item);
      return accumulator;
    }, {});

    const orderedEntries = CUISINE_FOLDERS.filter((folder) => grouped[folder]).map((folder) => [folder, grouped[folder]] as const);
    const customEntries = Object.entries(grouped).filter(([folder]) => !CUISINE_FOLDERS.includes(folder as (typeof CUISINE_FOLDERS)[number]));

    return [...orderedEntries, ...customEntries];
  }, [visibleMenu]);

  const metrics = useMemo(() => {
    const total = orders.length;
    const active = orders.filter((order) => order.status === 'NEW' || order.status === 'PREP').length;
    const completed = orders.filter((order) => order.status === 'COLLECTED' || order.status === 'OUT_FOR_DELIVERY').length;
    const ready = orders.filter((order) => order.status === 'READY').length;
    const avgEta =
      total > 0 ? Math.round(orders.reduce((sum, order) => sum + order.estimatedMins, 0) / total) : 0;
    const quickTickets = orders.filter((order) => getTimingLabel(order.estimatedMins) === 'Quick').length;
    const connectedPartners = partners.filter((partner) => partner.active).length;
    return { total, active, completed, ready, avgEta, quickTickets, connectedPartners };
  }, [orders, partners]);

  const topPriorityOrders = useMemo(() => {
    return [...orders]
      .sort((first, second) => first.estimatedMins - second.estimatedMins)
      .slice(0, 3);
  }, [orders]);

  async function createOrder(payload: CreateOrderPayload) {
    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        requestedSlot: new Date(payload.requestedSlot).toISOString()
      })
    });

    if (!response.ok) {
      throw new Error('Unable to create order. Check form values and try again.');
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      await createOrder(form);
      const selectedItem = menuItems.find((item) => item.id === selectedMenuId) ?? PREMADE_MENU[0];
      setForm({
        customerName: '',
        itemName: selectedItem.name,
        quantity: 1,
        requestedSlot: getLocalDatetime(30),
        estimatedMins: selectedItem.estimatedMins
      });
      await refreshOrders();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function addDemoOrder() {
    const randomCustomer = DEMO_NAMES[Math.floor(Math.random() * DEMO_NAMES.length)];
    const randomMenu = menuItems[Math.floor(Math.random() * menuItems.length)] ?? PREMADE_MENU[0];
    const quantity = Math.floor(Math.random() * 3) + 1;

    setIsSubmitting(true);
    setFormError('');

    try {
      await createOrder({
        customerName: randomCustomer,
        itemName: randomMenu.name,
        quantity,
        estimatedMins: randomMenu.estimatedMins,
        requestedSlot: getLocalDatetime(20)
      });
      await refreshOrders();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not add demo order.';
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function createFromMenu(menuItem: MenuItem) {
    const randomCustomer = DEMO_NAMES[Math.floor(Math.random() * DEMO_NAMES.length)];
    setIsSubmitting(true);
    try {
      await createOrder({
        customerName: randomCustomer,
        itemName: menuItem.name,
        quantity: 1,
        estimatedMins: menuItem.estimatedMins,
        requestedSlot: getLocalDatetime(25)
      });
      await refreshOrders();
    } catch {
      setFormError('Could not push menu item to kitchen queue.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function addMenuItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const estimatedMins = menuForm.timingLabel === 'Quick' ? 8 : menuForm.timingLabel === 'Steady' ? 14 : 21;

    const newItem: MenuItem = {
      id: `${menuForm.name.toLowerCase().replaceAll(' ', '-')}-${Date.now()}`,
      name: menuForm.name,
      category: menuForm.category,
      cuisine: menuForm.cuisine,
      timingLabel: menuForm.timingLabel,
      estimatedMins,
      price: menuForm.price,
      image: menuForm.image,
      isHouseSpecial: false
    };

    setMenuItems((current) => [newItem, ...current]);
    setSelectedMenuId(newItem.id);
    setForm((current) => ({ ...current, itemName: newItem.name, estimatedMins: newItem.estimatedMins }));
    setMenuForm({
      name: '',
      category: 'Sides',
      cuisine: 'Italian',
      timingLabel: 'Steady',
      price: 8,
      image: '/menu/garden-pasta.svg'
    });
  }

  function syncSelectedMenu(menuId: string) {
    setSelectedMenuId(menuId);
    const selectedItem = menuItems.find((menuItem) => menuItem.id === menuId);
    if (!selectedItem) {
      return;
    }
    setForm((current) => ({
      ...current,
      itemName: selectedItem.name,
      estimatedMins: selectedItem.estimatedMins
    }));
  }

  function togglePartner(partnerId: string) {
    setPartners((current) =>
      current.map((partner) =>
        partner.id === partnerId ? { ...partner, active: !partner.active } : partner
      )
    );
  }

  function sendBroadcast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = broadcastText.trim();
    if (trimmed.length === 0) {
      return;
    }

    const newMessage: CommsMessage = {
      id: `${Date.now()}`,
      channel: 'Kitchen Broadcast',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((current) => [newMessage, ...current].slice(0, 8));
    setBroadcastText('');
  }

  async function runLunchRush() {
    const batch = Array.from({ length: 5 }).map((_, index) => {
      const randomCustomer = DEMO_NAMES[Math.floor(Math.random() * DEMO_NAMES.length)];
      const randomMenu = menuItems[Math.floor(Math.random() * menuItems.length)] ?? PREMADE_MENU[0];
      return createOrder({
        customerName: `${randomCustomer} ${index + 1}`,
        itemName: randomMenu.name,
        quantity: Math.floor(Math.random() * 2) + 1,
        estimatedMins: randomMenu.estimatedMins,
        requestedSlot: getLocalDatetime(15 + index * 4)
      });
    });

    setIsSubmitting(true);
    setFormError('');
    try {
      await Promise.all(batch);
      await refreshOrders();
    } catch {
      setFormError('Could not generate rush batch.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function clearBoardFilters() {
    setSearchQuery('');
    setStatusFilter('ALL');
    setMenuFilter('ALL');
    setCuisineFolder('ALL');
  }

  async function manualRefresh() {
    await refreshOrders();
  }

  function exportSnapshot() {
    if (typeof window === 'undefined') {
      return;
    }

    const payload = {
      generatedAt: new Date().toISOString(),
      stats: metrics,
      orders,
      menuItems,
      partners,
      messages
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const anchor = window.document.createElement('a');
    anchor.href = url;
    anchor.download = `kitchen-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  }

  async function moveOrder(orderId: string, status: OrderStatus) {
    await fetch(`${API_URL}/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    await refreshOrders();
  }

  if (loading) {
    return <p className="mt-6 text-slate-500">Loading kitchen board…</p>;
  }

  return (
    <section className="mt-8 space-y-6">
      <div className="rounded-3xl border border-orange-100 bg-gradient-to-r from-rose-100 via-orange-100 to-amber-100 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Pastel Kitchen Mode</p>
            <h2 className="mt-1 text-xl font-bold text-rose-900">Professional service flow for high-volume kitchen operations</h2>
            <p className="mt-1 text-sm text-rose-700">Timing is label-based for now: Quick / Steady / Slow until real calibration is added.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2 py-1 font-semibold ${
                  syncStatus === 'online'
                    ? 'bg-emerald-100 text-emerald-700'
                    : syncStatus === 'syncing'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-rose-100 text-rose-700'
                }`}
              >
                {syncStatus === 'online' ? 'API Connected' : syncStatus === 'syncing' ? 'Syncing...' : 'API Offline'}
              </span>
              <span className="rounded-full bg-white px-2 py-1 font-semibold text-rose-700">Last Sync: {lastUpdated}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setRushMode((current) => !current)}
              className="rounded-full border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              {rushMode ? 'Rush Mode ON 🔥' : 'Rush Mode OFF'}
            </button>
            <button
              onClick={() => void manualRefresh()}
              className="rounded-full border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              Refresh Now
            </button>
            <button
              onClick={exportSnapshot}
              className="rounded-full border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              Export Snapshot
            </button>
          </div>
        </div>
      </div>

      {boardNotice && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{boardNotice}</div>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <article className="rounded-2xl border border-pink-200 bg-pink-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-pink-600">Total Tickets</p>
          <p className="mt-2 text-2xl font-bold text-pink-900">{metrics.total}</p>
        </article>
        <article className="rounded-2xl border border-orange-200 bg-orange-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-orange-600">Active Queue</p>
          <p className="mt-2 text-2xl font-bold text-orange-900">{metrics.active}</p>
        </article>
        <article className="rounded-2xl border border-lime-200 bg-lime-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-lime-700">Ready Now</p>
          <p className="mt-2 text-2xl font-bold text-lime-900">{metrics.ready}</p>
        </article>
        <article className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-cyan-700">Completed</p>
          <p className="mt-2 text-2xl font-bold text-cyan-900">{metrics.completed}</p>
        </article>
        <article className="rounded-2xl border border-violet-200 bg-violet-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-violet-700">Average ETA</p>
          <p className="mt-2 text-2xl font-bold text-violet-900">{metrics.avgEta}m</p>
        </article>
        <article className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-amber-700">Quick Label Tickets</p>
          <p className="mt-2 text-2xl font-bold text-amber-900">{metrics.quickTickets}</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-emerald-700">Connected Services</p>
          <p className="mt-2 text-2xl font-bold text-emerald-900">{metrics.connectedPartners}</p>
        </article>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-indigo-800">Commander Panel</h2>
                <p className="mt-1 text-xs text-indigo-700">Run quick kitchen actions and keep board controls in one place.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={isSubmitting}
                  onClick={() => void runLunchRush()}
                  className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  Launch Lunch Rush (5)
                </button>
                <button
                  onClick={clearBoardFilters}
                  className="rounded-md border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Reset Filters
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {ORDER_CHANNELS.map((channel) => (
                <div key={channel} className="rounded-md border border-indigo-200 bg-white px-3 py-2 text-xs font-medium text-indigo-700">
                  Order Channel: {channel}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-orange-800">Kitchen Board</h2>
            <p className="mt-1 text-xs text-orange-700">Every ticket is clearly labeled for status and timing profile.</p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search customer or dish"
              className="min-w-52 flex-1 rounded-md border border-orange-200 bg-white px-3 py-2 text-sm focus:border-orange-300 focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'ALL' | OrderStatus)}
              className="rounded-md border border-orange-200 bg-white px-3 py-2 text-sm focus:border-orange-300 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-5">
            {STATUSES.map((status) => (
                <div key={status} className="rounded-2xl border border-orange-200 bg-white/70 p-3">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-orange-800">{formatStatus(status)}</h2>
                    <span className="rounded-full bg-orange-100 px-2 py-1 text-xs text-orange-700">{columns[status].length}</span>
                </div>

                <div className="space-y-3">
                  {columns[status].map((order) => {
                    const nextStatus = NEXT_STATUS[order.status];

                    return (
                      <article
                        key={order.id}
                        className={`rounded-xl border bg-white p-3 ${rushMode && order.estimatedMins <= 12 ? 'border-rose-300 bg-rose-50/40' : 'border-orange-200'}`}
                      >
                        <p className="text-sm font-semibold text-orange-900">{order.customerName}</p>
                        <p className="text-sm text-orange-700">
                          {order.quantity}x {order.itemName}
                        </p>
                        <p className="mt-1 text-xs text-orange-600">
                          Slot: {new Date(order.requestedSlot).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="mt-1 text-xs text-orange-600">Timing Label: {getTimingLabel(order.estimatedMins)}</p>
                        <p className="mt-1 text-xs text-orange-600">Current ETA: {order.estimatedMins} mins (not calibrated yet)</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {nextStatus && (
                            <button
                              onClick={() => void moveOrder(order.id, nextStatus)}
                              className="rounded-md bg-orange-600 px-2 py-1 text-xs font-medium text-white hover:bg-orange-500"
                            >
                              Move to {formatStatus(nextStatus)}
                            </button>
                          )}
                          <button
                            onClick={() => void moveOrder(order.id, 'NEW')}
                            className="rounded-md border border-orange-200 px-2 py-1 text-xs text-orange-700 hover:bg-orange-100"
                          >
                            Reset
                          </button>
                        </div>
                      </article>
                    );
                  })}
                    {columns[status].length === 0 && <p className="text-xs text-orange-400">No tickets</p>}
                </div>
              </div>
            ))}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-rose-800">Food Studio</h2>
              <div className="flex flex-wrap gap-2">
                <select
                  value={menuFilter}
                  onChange={(event) => setMenuFilter(event.target.value as 'ALL' | MenuItem['category'])}
                  className="rounded-md border border-rose-200 bg-white px-3 py-2 text-sm text-rose-800"
                >
                  <option value="ALL">All Categories</option>
                  {MENU_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  value={cuisineFolder}
                  onChange={(event) => setCuisineFolder(event.target.value)}
                  className="rounded-md border border-rose-200 bg-white px-3 py-2 text-sm text-rose-800"
                >
                  <option value="ALL">All Cuisine Folders</option>
                  {CUISINE_FOLDERS.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {menuByCuisine.map(([folderName, items]) => (
                <section key={folderName} className="rounded-2xl border border-rose-200 bg-white p-3">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-rose-700">Folder: {folderName}</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((menuItem) => (
                      <article key={menuItem.id} className="overflow-hidden rounded-2xl border border-rose-200 bg-white">
                        <img src={menuItem.image} alt={menuItem.name} className="h-28 w-full object-cover" />
                        <div className="p-3">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-rose-900">{menuItem.name}</p>
                            <p className="text-xs font-semibold text-rose-700">£{menuItem.price.toFixed(2)}</p>
                          </div>
                          <p className="mt-1 text-xs text-rose-700">{menuItem.cuisine} • {menuItem.category} • Label: {menuItem.timingLabel}</p>
                          {menuItem.isHouseSpecial && (
                            <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700">House Special</p>
                          )}
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => syncSelectedMenu(menuItem.id)}
                              className="rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Use in Form
                            </button>
                            <button
                              disabled={isSubmitting}
                              onClick={() => void createFromMenu(menuItem)}
                              className="rounded-md bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                            >
                              Send to Queue
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
              {menuByCuisine.length === 0 && <p className="text-xs text-rose-500">No dishes in this folder filter.</p>}
            </div>
          </div>
        </div>

        <aside className="space-y-4 xl:col-span-4">
          <form onSubmit={submitOrder} className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-cyan-800">Create Ticket</h2>
            <p className="mt-1 text-xs text-cyan-700">Linked to menu so prep labels and dish names stay consistent.</p>
            <div className="mt-3 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-cyan-700">Menu Selection</label>
              <select
                value={selectedMenuId}
                onChange={(event) => syncSelectedMenu(event.target.value)}
                className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm text-cyan-900"
              >
                {menuItems.map((menuItem) => (
                  <option key={menuItem.id} value={menuItem.id}>
                    {menuItem.name} ({menuItem.timingLabel})
                  </option>
                ))}
              </select>

              <label className="block text-xs font-semibold uppercase tracking-wide text-cyan-700">Customer Name</label>
              <input
                required
                value={form.customerName}
                onChange={(event) => setForm((current) => ({ ...current, customerName: event.target.value }))}
                placeholder="Customer name"
                className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm focus:border-cyan-300 focus:outline-none"
              />

              <label className="block text-xs font-semibold uppercase tracking-wide text-cyan-700">Dish Label</label>
              <input
                required
                value={form.itemName}
                onChange={(event) => setForm((current) => ({ ...current, itemName: event.target.value }))}
                placeholder="Dish label"
                className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm focus:border-cyan-300 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  min={1}
                  type="number"
                  value={form.quantity}
                  onChange={(event) => setForm((current) => ({ ...current, quantity: Number(event.target.value) }))}
                  placeholder="Qty"
                  className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm focus:border-cyan-300 focus:outline-none"
                />
                <input
                  required
                  min={1}
                  type="number"
                  value={form.estimatedMins}
                  onChange={(event) => setForm((current) => ({ ...current, estimatedMins: Number(event.target.value) }))}
                  placeholder="Fallback ETA"
                  className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm focus:border-cyan-300 focus:outline-none"
                />
              </div>
              <input
                required
                type="datetime-local"
                value={form.requestedSlot}
                onChange={(event) => setForm((current) => ({ ...current, requestedSlot: event.target.value }))}
                className="w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm focus:border-cyan-300 focus:outline-none"
              />

              <p className="text-xs text-cyan-700">Timing label auto-classifies tickets as Quick / Steady / Slow.</p>

              {formError && <p className="text-xs text-rose-600">{formError}</p>}

              <div className="flex gap-2">
                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="rounded-md bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:bg-cyan-300"
                >
                  {isSubmitting ? 'Adding...' : 'Add Ticket'}
                </button>
                <button
                  disabled={isSubmitting}
                  type="button"
                  onClick={() => void addDemoOrder()}
                  className="rounded-md border border-cyan-200 px-3 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Quick Demo Order
                </button>
              </div>
            </div>
          </form>

          <form onSubmit={addMenuItem} className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50 p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-fuchsia-800">Add Menu Item</h2>
            <p className="mt-1 text-xs text-fuchsia-700">Create your own pre-made dishes and instantly use them in ticket forms.</p>
            <div className="mt-3 space-y-2">
              <input
                required
                value={menuForm.name}
                onChange={(event) => setMenuForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Dish name"
                className="w-full rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={menuForm.category}
                  onChange={(event) =>
                    setMenuForm((current) => ({
                      ...current,
                      category: event.target.value as MenuItem['category']
                    }))
                  }
                  className="rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
                >
                  {MENU_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  value={menuForm.cuisine}
                  onChange={(event) => setMenuForm((current) => ({ ...current, cuisine: event.target.value }))}
                  className="rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
                >
                  {CUISINE_FOLDERS.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={menuForm.timingLabel}
                  onChange={(event) =>
                    setMenuForm((current) => ({
                      ...current,
                      timingLabel: event.target.value as TimingLabel
                    }))
                  }
                  className="rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Quick">Quick</option>
                  <option value="Steady">Steady</option>
                  <option value="Slow">Slow</option>
                </select>
              </div>
              <input
                required
                min={1}
                step={0.5}
                type="number"
                value={menuForm.price}
                onChange={(event) => setMenuForm((current) => ({ ...current, price: Number(event.target.value) }))}
                placeholder="Price"
                className="w-full rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
              />
              <select
                value={menuForm.image}
                onChange={(event) => setMenuForm((current) => ({ ...current, image: event.target.value }))}
                className="w-full rounded-md border border-fuchsia-200 bg-white px-3 py-2 text-sm"
              >
                <option value="/menu/sunrise-pizza.svg">Image Style A</option>
                <option value="/menu/garden-pasta.svg">Image Style B</option>
                <option value="/menu/blush-boba.svg">Image Style C</option>
                <option value="/menu/cosy-burger.svg">Image Style D</option>
              </select>
              <button type="submit" className="rounded-md bg-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-500">
                Add to Menu
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-lime-200 bg-lime-50 p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-lime-800">Services Integration</h2>
            <p className="mt-1 text-xs text-lime-700">Toggle connected ordering and delivery services.</p>
            <div className="mt-3 space-y-2">
              {partners.map((partner) => (
                <div key={partner.id} className="rounded-md border border-lime-200 bg-white p-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-lime-900">{partner.name}</p>
                      <p className="text-[11px] text-lime-700">{partner.type} • {partner.contact}</p>
                    </div>
                    <button
                      onClick={() => togglePartner(partner.id)}
                      className={`rounded-full px-2 py-1 text-[11px] font-semibold ${partner.active ? 'bg-lime-200 text-lime-900' : 'bg-slate-200 text-slate-700'}`}
                    >
                      {partner.active ? 'Connected' : 'Paused'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={sendBroadcast} className="rounded-2xl border border-violet-200 bg-violet-50 p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-violet-800">Communication Hub</h2>
            <p className="mt-1 text-xs text-violet-700">Send quick ops messages to kitchen team and partner channels.</p>
            <div className="mt-3 space-y-2">
              <input
                value={broadcastText}
                onChange={(event) => setBroadcastText(event.target.value)}
                placeholder="Example: Delay on Margherita Pizza, rider pickup in 8 minutes"
                className="w-full rounded-md border border-violet-200 bg-white px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-md bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500">
                Broadcast
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {messages.map((message) => (
                <div key={message.id} className="rounded-md border border-violet-200 bg-white p-2">
                  <p className="text-[11px] font-semibold text-violet-800">{message.channel} • {message.timestamp}</p>
                  <p className="text-xs text-violet-700">{message.text}</p>
                </div>
              ))}
              {messages.length === 0 && <p className="text-xs text-violet-500">No messages sent yet.</p>}
            </div>
          </form>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-amber-900">Hot Queue</h2>
            <p className="mt-1 text-xs text-amber-700">Most urgent tickets by ETA.</p>
            <div className="mt-3 space-y-2">
              {topPriorityOrders.map((order) => (
                <div key={order.id} className="rounded-md border border-amber-200 bg-white p-2">
                  <p className="text-xs font-semibold text-amber-900">{order.customerName}</p>
                  <p className="text-xs text-amber-700">{order.itemName}</p>
                  <p className="text-xs text-amber-700">Label {getTimingLabel(order.estimatedMins)} • {formatStatus(order.status)}</p>
                </div>
              ))}
              {topPriorityOrders.length === 0 && <p className="text-xs text-amber-500">No active tickets yet.</p>}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
