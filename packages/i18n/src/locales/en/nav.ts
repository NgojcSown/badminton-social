import type { Widen } from "../../types";
import type { nav as vi } from "../vi/nav";

export const nav: Widen<typeof vi> = {
  home: "Home",
  feed: "Feed",
  findPartners: "Find partners",
  clubs: "Clubs",
  rankings: "Rankings",
  tournaments: "Tournaments",
  bookings: "Bookings",
  owner: "Manage courts",
  admin: "Admin",
  adminReports: "Reports",
  adminCourts: "Courts (admin)",
  adminSubmissions: "Court submissions",
  adminMenu: "Admin",
  courts: "Courts",
  messages: "Messages",
  menu: "Menu",
  mainNav: "Main navigation",
  profile: "Profile",
  settings: "Settings",
};
