export const PLATS = ["senegalais", "europeen"] as const;
export type Plat = (typeof PLATS)[number];
export const PLAT_LABEL: Record<Plat, string> = { senegalais: "Plat sénégalais", europeen: "Plat européen" };

/** 1 = Monday … 5 = Friday. An empty name means that dish is not served that day. */
export type DayMenu = { weekday: number; senegalais: string; europeen: string };

export type DayOrder = {
  personId: string;
  name: string;
  plat: Plat;
  platName: string;
  updatedAt: string;
};

export type Me = { pid: string; name: string; admin: boolean };

/** What a colleague sees: today's menu and their own choice. */
export type TodayPayload = {
  today: string;
  menu: DayMenu | null;
  /** "12h": choose before that. */
  deadline: string;
  /** The deadline has passed. */
  late: boolean;
  /** Closed by the organizer, or late. */
  closed: boolean;
  me: Me | null;
  myOrder: DayOrder | null;
  count: number;
};

/** What the organizer sees for today. */
export type AdminDayPayload = {
  today: string;
  menu: DayMenu | null;
  deadline: string;
  late: boolean;
  /** Closed by hand by the organizer. */
  closed: boolean;
  orders: DayOrder[];
};

export type WeekPayload = { days: DayMenu[] };
