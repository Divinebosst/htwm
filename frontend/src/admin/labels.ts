/* Plain-language names for permissions, shown on the Staff and My account pages. */

export const PERMISSION_LABELS: Record<string, string> = {
  "dashboard.view": "See the dashboard",
  "events.edit": "Add and edit events",
  "services.edit": "Edit service times",
  "prayer.view": "Read prayer requests",
  "prayer.view_private": "Read private prayer requests",
  "prayer.edit": "Update prayer requests",
  "gifts.view": "See gifts",
  "gifts.edit": "Confirm gifts",
  "giving.edit": "Edit giving categories",
  "store.edit": "Add and edit store items",
  "orders.view": "See store orders",
  "orders.edit": "Update store orders",
  "settings.view": "See church settings",
  "settings.edit_contact": "Edit contact details",
  "settings.edit_payment": "Edit the giving currency and amounts",
  "users.view": "See staff accounts",
  "users.edit": "Add and manage staff accounts",
  "audit.view": "Read the audit log",
  "content.edit": "Edit website text, leaders, ministries and branches",
  "sermons.edit": "Add and edit sermons",
  "posts.edit": "Write devotionals and news",
  "gallery.edit": "Add photos and videos",
  "live.edit": "Switch the live stream on and off",
  "testimonies.review": "Review and publish testimonies",
  "enquiries.view": "Read enquiries",
  "enquiries.edit": "Update enquiries",
};

export const ROLE_SUMMARY: Record<string, string> = {
  system_admin: "Everything, including payment details and all staff accounts.",
  admin: "Runs the church office: events, website content, gifts, the store, contact details and Pastor or Caretaker accounts.",
  pastor: "Events, sermons, devotionals, testimonies, enquiries and every prayer request. Can see gifts and store orders.",
  caretaker: "Keeps events, service times, photos and the live stream up to date.",
};

export function niceField(name: string) {
  const s = name.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
