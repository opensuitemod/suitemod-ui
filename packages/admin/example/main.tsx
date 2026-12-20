import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  AdminShell,
  Button,
  type Column,
  compose,
  DataTable,
  PageFinder,
  resourceDestinations,
  RowActions,
} from "@suitemod/admin";
import {
  Building2,
  ChevronRight,
  Contact,
  Layers,
  Mail,
  Plus,
  Search,
  Star,
  Users,
  UsersRound,
} from "lucide-react";
import { people, type Person } from "./data.js";
import { Avatar, RecordPanel, Status } from "./person.js";
import "./style.css";

type DirectoryView = {
  rows: Person[];
  stars: string[];
  toggle: (id: string) => void;
  route: string;
  base: string;
  filter?: string;
};
const pages = compose<DirectoryView>([
  {
    id: "directory",
    resources: [
      {
        id: "people",
        label: "People",
        icon: <Users />,
        render: (ctx) => <Directory {...ctx} />,
      },
      {
        id: "teams",
        label: "Teams",
        icon: <UsersRound />,
        render: (ctx) => <Groups rows={ctx.rows} field="team" />,
      },
      {
        id: "locations",
        label: "Locations",
        icon: <Building2 />,
        render: (ctx) => <Groups rows={ctx.rows} field="office" />,
      },
      {
        id: "invitations",
        label: "Invitations",
        icon: <Mail />,
        render: (ctx) => <Directory {...ctx} subset="Invited" />,
      },
      {
        id: "starred",
        label: "Starred",
        icon: <Star />,
        render: (ctx) => <Directory {...ctx} subset="Starred" />,
      },
    ],
  },
]);

function Groups({ rows, field }: { rows: Person[]; field: "team" | "office" }) {
  const names = [...new Set(rows.map((p) => p[field]))].sort();
  return (
    <div className="sheet">
      {names.map((name) => {
        const members = rows.filter((p) => p[field] === name);
        return (
          <a
            key={name}
            className="group-link"
            href={"#people/" + field + "/" + encodeURIComponent(name)}
          >
            <strong>{name}</strong>
            <span>
              {members.length} {members.length === 1 ? "person" : "people"}
            </span>
            <span>
              {members.slice(0, 4).map((p) => (
                <Avatar key={p.id} person={p} />
              ))}
            </span>
            <ChevronRight size={18} />
          </a>
        );
      })}
    </div>
  );
}
function Directory({
  rows,
  stars,
  toggle,
  route,
  base,
  filter,
  subset,
}: DirectoryView & { subset?: "Invited" | "Starred" }) {
  const [query, search] = useState("");
  const [team, select] = useState(route === "team" ? (filter ?? "") : "");
  const [status, show] = useState("");
  const [size, resize] = useState(10);
  const [sorting, sort] = useState("");
  const office = route === "office" ? filter : "";
  const matching = useMemo(() => {
    const list = rows.filter(
      (p) =>
        (subset !== "Starred" || stars.includes(p.id)) &&
        (subset !== "Invited" || p.status === "Invited") &&
        (!team || team === p.team) &&
        (!office || p.office === office) &&
        (!status || status === p.status) &&
        [p.name, p.email, p.role, p.office, p.team]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
    if (sorting === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sorting === "team") list.sort((a, b) => a.team.localeCompare(b.team));
    return list;
  }, [rows, team, office, status, query, stars, subset, sorting]);
  // Keep links mounted when the inspector opens so focus can return on close.
  const columns = useMemo<Column<Person>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Person",
        cell: ({ row: { original: p } }) => (
          <a href={base + "/profile/" + p.id} className="person">
            <Avatar person={p} />
            <span>
              <strong>
                {p.name}
                {stars.includes(p.id) && (
                  <Star aria-label="Starred" size={13} fill="currentColor" />
                )}
              </strong>
              <small>{p.email}</small>
            </span>
          </a>
        ),
      },
      {
        accessorKey: "team",
        header: "Team",
        cell: ({ row: { original: p } }) => (
          <span className="assignment">
            {p.team}
            <small>{p.role}</small>
          </span>
        ),
      },
      { accessorKey: "office", header: "Location" },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row: { original: p } }) => <Status status={p.status} />,
      },
      {
        id: "actions",
        header: () => <span>Actions</span>,
        cell: ({ row: { original: p } }) => (
          <RowActions
            name={p.name}
            primary={{
              label: "View profile",
              href: base + "/profile/" + p.id,
              icon: <Contact size={16} />,
            }}
            editHref={base + "/edit/" + p.id}
            more={[
              {
                label: stars.includes(p.id) ? "Remove star" : "Star person",
                icon: <Star size={15} />,
                onSelect: () => toggle(p.id),
              },
            ]}
          />
        ),
      },
    ],
    [base, stars, toggle],
  );
  const selectFilter = (
    label: string,
    value: string,
    set: (s: string) => void,
    items: string[],
    placeholder: string,
  ) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {items.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  return (
    <div className="sheet">
      <div className="filters">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search people"
            placeholder="Search people, roles or email"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {selectFilter(
          "Team filter",
          team,
          select,
          [...new Set(rows.map((p) => p.team))].sort(),
          "All teams",
        )}
        {subset !== "Invited" &&
          selectFilter(
            "Status filter",
            status,
            show,
            ["Active", "Invited", "On leave"],
            "All statuses",
          )}
        {office && (
          <a className="link" href="#people">
            {office} ×
          </a>
        )}
        <span className="touch-sort">
          {selectFilter("Sort by", sorting, sort, ["name", "team"], "Sort by")}
        </span>
        <label className="rows">
          Rows
          <select value={size} onChange={(e) => resize(Number(e.target.value))}>
            {[5, 10, 25].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <DataTable
        label="Directory"
        rows={matching}
        rowKey={(person) => person.id}
        pageSize={size}
        empty={
          subset === "Starred" && !stars.length
            ? "Use More actions on a person to star them."
            : "No matches. Try a different name or filter."
        }
        columns={columns}
      />
    </div>
  );
}

function App() {
  const [hash, setHash] = useState(location.hash);
  const [rows, setRows] = useState(people);
  const [stars, setStars] = useState(["2", "8", "13"]);
  useEffect(() => {
    const change = () => setHash(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const [key, ...segments] = hash.slice(1).split("/");
  const group = segments[0] === "team" || segments[0] === "office";
  const [action = "", id] = segments.slice(group ? 2 : 0);
  const current = pages.has(key) ? key : "people";
  const page = pages.get(current)!;
  const person = rows.find((p) => p.id === id);
  const route = segments[0];
  const filter =
    route === "team" || route === "office"
      ? rows.find((p) => encodeURIComponent(p[route]) === segments[1])?.[route]
      : undefined;
  const base =
    "#" + current + (group ? "/" + segments.slice(0, 2).join("/") : "");
  const close = () => {
    location.hash = base;
  };
  const toggle = useCallback(
    (id: string) =>
      setStars((ids) =>
        ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id],
      ),
    [],
  );
  const content: ReactNode = page.render({
    rows,
    stars,
    route,
    filter,
    base,
    toggle,
  });
  return (
    <AdminShell
      resources={pages}
      current={current}
      label="Staff directory"
      brand={
        <a className="wordmark" href="#people">
          <Layers />
          Cedar Works
        </a>
      }
      breadcrumb={
        <div className="crumb">
          Directory <ChevronRight size={14} /> {page.label}
        </div>
      }
      switcher={
        <div className="workspace">
          <Building2 size={20} />
          <span>
            Cedar Works<small>Staff directory</small>
          </span>
        </div>
      }
      tools={<PageFinder pages={resourceDestinations(pages)} />}
      account={
        <a
          href="#people/profile/1"
          aria-label="AM · Avery Morgan’s profile"
          className="account"
        >
          AM
        </a>
      }
    >
      <div className="title">
        <h1>{page.label}</h1>
        <Button asChild>
          <a href="#people/new">
            <Plus />
            New person
          </a>
        </Button>
      </div>
      <section key={base}>{content}</section>
      <footer>
        Suitemod Admin demo · Fictional directory · Changes reset on reload
      </footer>
      {(action === "new" ||
        ((action === "edit" || action === "profile") && person)) && (
        <RecordPanel
          key={action + id}
          person={action === "new" ? undefined : person}
          editing={action !== "profile"}
          close={close}
          people={rows}
          base={base}
          save={(p) => {
            setRows(
              person ? rows.map((r) => (r.id === p.id ? p : r)) : [p, ...rows],
            );
            location.hash = base + "/profile/" + p.id;
          }}
        />
      )}
    </AdminShell>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
