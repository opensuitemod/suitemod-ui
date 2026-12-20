import { Button, Inspector } from "@suitemod/admin";
import { CircleCheck, Clock3, CalendarDays, Pencil } from "lucide-react";
import { teams, offices, statuses, type Person } from "./data.js";

export function Avatar({ person }: { person: Person }) {
  return (
    <span
      aria-hidden="true"
      className={"avatar tone-" + (Number(person.id) % 5)}
    >
      {person.name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")}
    </span>
  );
}
export function Status({ status }: { status: string }) {
  const Icon =
    status === "Active"
      ? CircleCheck
      : status === "Invited"
        ? Clock3
        : CalendarDays;
  return (
    <span className="state" data-status={status}>
      <Icon size={15} />
      {status}
    </span>
  );
}
function Choice({
  label,
  options,
  value,
}: {
  label: string;
  options: string[];
  value?: string;
}) {
  return (
    <label>
      {label}
      <select name={label} defaultValue={value}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

export function RecordPanel({
  base,
  person,
  editing,
  save,
  close,
  people,
}: {
  base: string;
  person?: Person;
  editing: boolean;
  save: (p: Person) => void;
  close: () => void;
  people: Person[];
}) {
  if (!editing && person)
    return (
      <Inspector title={person.name} description={person.role} onClose={close}>
        <dl className="details">
          {[
            ["Work email", person.email],
            ["Team", person.team],
            ["Location", person.office],
            ["Status", <Status key="status" status={person.status} />],
          ].map(([field, value]) => (
            <div key={String(field)}>
              <dt>{field}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Button asChild>
          <a href={base + "/edit/" + person.id}>
            <Pencil />
            Edit profile
          </a>
        </Button>
        <h3 className="related">Also in {person.team}</h3>
        {people
          .filter((p) => p.team === person.team && p.id !== person.id)
          .map((p) => (
            <a className="coworker" key={p.id} href={base + "/profile/" + p.id}>
              <Avatar person={p} />
              <span>
                {p.name}
                <small>{p.role}</small>
              </span>
            </a>
          ))}
        {people.filter((p) => p.team === person.team).length === 1 && (
          <p>No other team members yet.</p>
        )}
      </Inspector>
    );
  return (
    <Inspector
      title={person ? "Edit profile" : "New person"}
      description="Changes stay in this demo until you reload. No email is sent."
      onClose={close}
    >
      <form
        className="record"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const get = (key: string) => String(form.get(key)).trim();
          const email = get("email").toLowerCase();
          if (people.some((p) => p.id !== person?.id && p.email === email)) {
            const field = e.currentTarget.elements.namedItem(
              "email",
            ) as HTMLInputElement;
            field.setCustomValidity(
              "This address is already in the directory.",
            );
            field.reportValidity();
            return;
          }
          save({
            name: get("name"),
            role: get("role"),
            team: get("Team"),
            office: get("Location"),
            status: get("Status"),
            email,
            id: person?.id ?? String(people.length + 1),
          });
        }}
      >
        <label>
          Full name
          <input
            required
            pattern=".*\S.*"
            name="name"
            defaultValue={person?.name}
          />
        </label>
        <label>
          Work email
          <input
            type="email"
            name="email"
            required
            defaultValue={person?.email}
            onInput={(e) => e.currentTarget.setCustomValidity("")}
          />
        </label>
        <label>
          Job title
          <input
            required
            pattern=".*\S.*"
            name="role"
            defaultValue={person?.role}
          />
        </label>
        <Choice label="Team" value={person?.team} options={teams} />
        <Choice label="Location" value={person?.office} options={offices} />
        <Choice
          label="Status"
          value={person?.status ?? "Invited"}
          options={statuses}
        />
        <div>
          <Button type="submit">
            {person ? "Save changes" : "Add person"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
      </form>
    </Inspector>
  );
}
