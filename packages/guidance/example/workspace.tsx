import { Layers, PanelLeft, Rows3 } from "lucide-react";
const params = new URLSearchParams(location.search);
export const page = params.get("page") ?? "new";
export const layout =
  params.get("layout") === "sidebar" ? "sidebar" : "standard";
const mode = layout === "sidebar" ? "&layout=sidebar" : "";
export function LayoutSwitch() {
  return (
    <nav className="cw-layout-switch" aria-label="Help center layout">
      {(["standard", "sidebar"] as const).map((view) => {
        const link = new URL(location.href);
        if (view === "sidebar") link.searchParams.set("layout", view);
        else link.searchParams.delete("layout");
        const Icon = view === "sidebar" ? PanelLeft : Rows3;
        return (
          <a
            key={view}
            href={link.href}
            aria-current={layout === view ? "true" : undefined}
          >
            <Icon size={15} aria-hidden />
            {view === "sidebar" ? "Sidebar" : "Standard"}
          </a>
        );
      })}
    </nav>
  );
}
export const urls = {
  new: location.pathname + (mode ? "?page=new" + mode : ""),
  directory: "?page=directory" + mode,
  help: "?page=help" + mode,
  updates: "?page=updates" + mode,
};
export const options = {
  scope: "cedar-demo:avery",
  endpoint: "./help.json",
  helpUrl: urls.help,
};
export function Brand() {
  return (
    <a className="cw-brand" href={urls.directory}>
      <Layers size={24} />
      Cedar Works
    </a>
  );
}
export const members = [
  {
    name: "Maya Chen",
    title: "Senior buyer",
    team: "Purchasing",
    office: "Seattle",
  },
  {
    name: "Priya Shah",
    title: "Procurement lead",
    team: "Purchasing",
    office: "Portland",
  },
  {
    name: "Amara Ellis",
    title: "Buyer",
    team: "Purchasing",
    office: "Seattle",
  },
  {
    name: "Luca Moretti",
    title: "Product designer",
    team: "Design",
    office: "Portland",
  },
  {
    name: "Sofia Park",
    title: "Design lead",
    team: "Design",
    office: "Seattle",
  },
  {
    name: "Jonah Reed",
    title: "Warehouse lead",
    team: "Inventory",
    office: "Bend",
  },
  {
    name: "Mateo Ruiz",
    title: "Inventory planner",
    team: "Inventory",
    office: "Bend",
  },
  {
    name: "Ravi Patel",
    title: "Receiving clerk",
    team: "Inventory",
    office: "Bend",
  },
  {
    name: "Rafael Ortiz",
    title: "Dispatch coordinator",
    team: "Operations",
    office: "Bend",
  },
  {
    name: "Avery Morgan",
    title: "Operations director",
    team: "Operations",
    office: "Portland",
  },
];
export const emailFor = (name: string) =>
  name.split(" ")[0].toLowerCase() + "@cedar.example";
export function Avatar({ name }: { name: string }) {
  return (
    <span
      className={"cw-avatar tone-" + (name.charCodeAt(0) % 4)}
      aria-hidden="true"
    >
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")}
    </span>
  );
}
export const context = page === "directory" ? "people" : "people/new";
