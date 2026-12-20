import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  MapPin,
  Plus,
  Search,
  Users,
  UserRound,
} from "lucide-react";
import { Frame } from "./frame.js";
import { Avatar, members, emailFor, page, urls } from "./workspace.js";
import "@suitemod/guidance/style.css";
import "./style.css";

const teams = [...new Set(members.map((m) => m.team))];
function Directory() {
  const [query, filter] = useState("");
  const matches = members.filter((p) =>
    [p.name, p.team, emailFor(p.name), p.title, p.office]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="cw-directory">
      <div className="cw-title">
        <h1>Team directory</h1>
        <a className="cw-action" data-guide="new" href={urls.new}>
          <Plus size={17} />
          New member
        </a>
      </div>
      <p>
        Open <strong>Page help</strong> to start a walkthrough that continues on
        the new member form.
      </p>
      <div className="cw-sheet">
        <label className="cw-search">
          <Search size={18} />
          <input
            type="search"
            data-guide="search"
            aria-label="Search people"
            placeholder="Search names, teams or email"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        {matches.map((m) => (
          <div className="cw-colleague" key={m.name}>
            <Avatar name={m.name} />
            <div>
              <strong>{m.name}</strong>
              <small>{emailFor(m.name)}</small>
            </div>
            <div>
              {m.team}
              <small>{m.title}</small>
            </div>
            <span>
              <MapPin size={15} />
              {m.office}
            </span>
          </div>
        ))}
        {!matches.length && (
          <output>No matches. Check the spelling or try the work email.</output>
        )}
      </div>
    </div>
  );
}
type Preview = {
  name: string;
  email: string;
  team: string;
  role: string;
  office: string;
};
function Entry() {
  const [team, pick] = useState(teams[0]);
  const [preview, show] = useState<Preview>();
  const coworkers = members.filter((m) => m.team === team);
  return (
    <div className="cw-entry">
      <a className="cw-back" href={urls.directory}>
        <ArrowLeft size={14} /> Back to directory
      </a>
      <h1>New team member</h1>
      <p>
        Prepare a directory entry for a colleague. Use fictional details for
        this demo.
      </p>
      <div className="cw-layout">
        <form
          className="cw-sheet"
          autoComplete="off"
          onInput={() => show(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const read = (key: string) => String(data.get(key)).trim();
            const email = read("email");
            if (members.some((m) => emailFor(m.name) === email.toLowerCase())) {
              const field = e.currentTarget.elements.namedItem(
                "email",
              ) as HTMLInputElement;
              field.setCustomValidity(
                "This address is already in the directory. Check the existing entry.",
              );
              field.reportValidity();
              show(undefined);
              return;
            }
            show({
              name: read("name"),
              email,
              team,
              role: read("role"),
              office: read("office"),
            });
            requestAnimationFrame(() =>
              document.getElementById("result")?.focus(),
            );
          }}
        >
          <fieldset>
            <legend>
              <UserRound />
              Profile
            </legend>
            <label>
              Display name
              <input
                required
                minLength={2}
                pattern=".*\S.*"
                name="name"
                placeholder="e.g. Noor Haddad"
                data-guide="name"
              />
            </label>
            <label>
              Work email
              <input
                type="email"
                required
                name="email"
                placeholder="name@cedar.example"
                data-guide="email"
                onInput={(e) => e.currentTarget.setCustomValidity("")}
              />
            </label>
          </fieldset>
          <fieldset>
            <legend>
              <Users />
              Assignment
            </legend>
            <label>
              Team
              <select
                data-guide="team"
                name="team"
                value={team}
                onChange={(e) => {
                  pick(e.target.value);
                  show(undefined);
                }}
              >
                {teams.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Location
              <select name="office" data-guide="office">
                {["Seattle", "Portland", "Bend", "Remote"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label className="cw-wide">
              Job title <span>(optional)</span>
              <input name="role" placeholder="e.g. Purchasing coordinator" />
            </label>
          </fieldset>
          <div className="cw-submit">
            <button type="submit" data-guide="review" className="cw-action">
              Review
              <ChevronRight size={16} />
            </button>
            <span>Preview only. No invitation will be sent.</span>
          </div>
          {preview && (
            <section
              className="cw-preview"
              tabIndex={-1}
              id="result"
              aria-live="polite"
            >
              <h2>
                <CheckCircle2 size={19} />
                Directory preview
              </h2>
              <p>
                {preview.name} · {preview.email}
              </p>
              <div>
                {[preview.role, preview.team, preview.office]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </section>
          )}
        </form>
        <aside className="cw-context">
          <div className="cw-guide">
            <h2>
              <CircleHelp />
              Adding someone new?
            </h2>
            <p>
              Choose <strong>Page help</strong> above for a guided tour. It
              waits while you fill in the required fields.
            </p>
            <a
              href={urls.help + "&guide=duplicates"}
              target="_blank"
              rel="noreferrer"
            >
              <BookOpen size={16} />
              Check for duplicate names
            </a>
          </div>
          <section aria-live="polite">
            <h2>{team} team</h2>
            {coworkers.map((m) => (
              <div className="cw-peer" key={m.name}>
                <Avatar name={m.name} />
                <span>
                  {m.name}
                  <small>{m.title}</small>
                </span>
              </div>
            ))}
            <a
              className="cw-more"
              target="_blank"
              rel="noreferrer"
              href={urls.directory}
            >
              View directory
              <ChevronRight size={15} />
            </a>
          </section>
        </aside>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Frame>{page === "directory" ? <Directory /> : <Entry />}</Frame>
  </StrictMode>,
);
