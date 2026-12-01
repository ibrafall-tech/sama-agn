export const PLATS = ["senegalais", "europeen"] as const;
export type Plat = (typeof PLATS)[number];
export const PLAT_LABEL: Record<Plat, string> = { senegalais: "Plat sénégalais", europeen: "Plat européen" };

/** 1 = Monday … 5 = Friday. An empty name means that dish is not served that day. */
export type DayMenu = { weekday: number; senegalais: string; europeen: string };

/** Optional things offered every day (drinks, dessert…). */
export type Extra = { id: string; name: string };

export type DayOrder = {
  personId: string;
  name: string;
  plat: Plat;
  platName: string;
  extras: string[];
  note: string;
  updatedAt: string;
};

export type Me = { pid: string; name: string; admin: boolean };

/** What a colleague sees: today's menu and their own choice. */
export type TodayPayload = {
  today: string;
  menu: DayMenu | null;
  extras: Extra[];
  closed: boolean;
  me: Me | null;
  myOrder: DayOrder | null;
  count: number;
};

/** What the organizer sees for today. */
export type AdminDayPayload = {
  today: string;
  menu: DayMenu | null;
  extras: Extra[];
  closed: boolean;
  orders: DayOrder[];
};

export type WeekPayload = { days: DayMenu[]; extras: Extra[] };
