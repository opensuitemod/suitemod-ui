export const teams = [
  "Operations",
  "Purchasing",
  "Inventory",
  "Finance",
  "Customer care",
  "Design",
];
export const offices = ["Portland", "Seattle", "Bend", "Remote"];
export const statuses = ["Active", "Invited", "On leave"];

export type Person = {
  id: string;
  name: string;
  email: string;
  team: string;
  role: string;
  office: string;
  status: string;
};

// Fictional staff. The directory and all its views use the same records.
const roster = [
  ["Avery Morgan", "Operations", "Operations director", "Portland", "Active"],
  ["Maya Chen", "Purchasing", "Senior buyer", "Seattle", "Active"],
  ["Elena Vargas", "Finance", "Accountant", "Portland", "Invited"],
  ["Jonah Reed", "Inventory", "Warehouse lead", "Bend", "Active"],
  ["Nadia Patel", "Customer care", "Support specialist", "Remote", "On leave"],
  ["Luca Moretti", "Design", "Product designer", "Portland", "Active"],
  ["Amara Ellis", "Purchasing", "Buyer", "Seattle", "Active"],
  ["Rafael Ortiz", "Operations", "Dispatch coordinator", "Bend", "Active"],
  ["Sofia Park", "Design", "Design lead", "Seattle", "Invited"],
  ["Mateo Ruiz", "Inventory", "Inventory planner", "Bend", "Active"],
  ["Ravi Patel", "Inventory", "Receiving clerk", "Bend", "Active"],
  ["Amal Hassan", "Operations", "Office manager", "Seattle", "Active"],
  ["Mira Nair", "Finance", "Controller", "Portland", "Active"],
  ["Daniel Lee", "Design", "Industrial designer", "Seattle", "On leave"],
  ["Carmen Díaz", "Customer care", "Customer care lead", "Portland", "Active"],
  ["Isaac Brooks", "Inventory", "Stock coordinator", "Bend", "Invited"],
  ["Priya Shah", "Purchasing", "Procurement lead", "Portland", "Active"],
  ["Alex Kim", "Customer care", "Support specialist", "Remote", "Active"],
];
export const people: Person[] = roster.map(
  ([name, team, role, office, status], i) => ({
    name,
    team,
    role,
    office,
    status,
    id: String(i + 1),
    email: name.split(" ")[0].toLowerCase() + "@cedar.example",
  }),
);
