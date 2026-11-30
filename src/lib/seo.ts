import { defaultStringifySearch } from "@tanstack/react-router";

export const siteOrigin = "https://adelepincemaille-psychologue.fr";

type PageSeo = {
  canonicalSearchKeys?: readonly string[];
};

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    seo?: PageSeo;
  }
}

export function canonicalUrl(
  pathname: string,
  search: Record<string, unknown> = {},
  searchKeys: readonly string[] = [],
): string {
  const url = new URL(siteOrigin);
  // Set the pathname separately so even a path starting with // cannot set the host.
  url.pathname = pathname.replace(/\/+$/, "") || "/";
  url.search = defaultStringifySearch(
    Object.fromEntries(
      searchKeys.filter((key) => Object.hasOwn(search, key)).map((key) => [key, search[key]]),
    ),
  );
  return url.href;
}
