import type { ReactNode } from "react";

export interface Resource<Context> {
  id: string;
  label: string;
  href?: string;
  description?: string;
  icon: ReactNode;
  render: (context: Context) => ReactNode;
}
export interface AdminModule<Context> {
  id: string;
  resources: Resource<Context>[];
}

// Only the host imports modules. There is no ambient registry or runtime code loading.
export function compose<Context>(modules: AdminModule<Context>[]) {
  const names = new Set<string>();
  const resources = new Map<string, Resource<Context>>();
  const validId = /^[a-z][a-z0-9_-]*$/;
  for (const module of modules) {
    if (!validId.test(module.id)) throw Error("Invalid module " + module.id);
    if (names.has(module.id)) throw Error("Duplicate module " + module.id);
    names.add(module.id);
    for (const resource of module.resources) {
      if (!validId.test(resource.id))
        throw Error("Invalid resource " + resource.id);
      if (!resource.label.trim())
        throw Error("Missing label for " + resource.id);
      if (resources.has(resource.id))
        throw Error("Duplicate resource " + resource.id);
      resources.set(resource.id, resource);
    }
  }
  return resources as ReadonlyMap<string, Resource<Context>>;
}

// Keep the finder and sidebar on the same ordered, host-authorized resources.
export function resourceDestinations<T>(
  resources: ReadonlyMap<string, Resource<T>>,
) {
  return Array.from(resources.values(), ({ id, label, href, icon }) => ({
    id,
    label,
    href: href ?? "#" + id,
    icon,
  }));
}
