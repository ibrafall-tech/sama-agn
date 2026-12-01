export const CATEGORIES = ["Plat", "Accompagnement", "Boisson", "Dessert"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Dish = {
  id: string;
  name: string;
  price: number;
  category: Category;
  position: number;
};

/** A line keeps the name and price at order time, so a later menu edit never changes it. */
export type OrderLine = { dishId: string; name: string; price: number; qty: number };

export type Order = {
  id: string;
  personId: string;
  name: string;
  note: string;
  lines: OrderLine[];
  total: number;
  createdBy: string;
  updatedAt: string;
};

/** An occasional group meal. `code` is only ever sent to the organizer. */
export type Meal = {
  id: string;
  slug: string;
  code: string;
  title: string;
  restaurant: string;
  date: string;
  deadline: string;
  closed: boolean;
  createdAt: string;
};

export type PublicMeal = Omit<Meal, "id" | "code">;

export type Me = { pid: string; name: string; admin: boolean };

/** What a colleague sees on the meal link. Dishes only once the code is entered. */
export type GuestPayload = {
  meal: PublicMeal;
  today: string;
  me: Me | null;
  unlocked: boolean;
  dishes: Dish[];
  myOrder: Order | null;
  count: number;
};

export type MealListItem = Meal & { orders: number; total: number };

export type AdminMealPayload = { meal: Meal; dishes: Dish[]; orders: Order[]; today: string };

export type MyMeal = PublicMeal & { myTotal: number | null };

export type Suggestion = { name: string; price: number; category: Category; count: number };

export type HistoryPayload = {
  suggestions: Suggestion[];
  previous: { title: string; restaurant: string; deadline: string; dishes: Omit<Dish, "id" | "position">[] } | null;
};
