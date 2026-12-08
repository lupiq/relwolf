import {find as jsonPath} from 'json-p3';

import {UpdaterError} from './errors.js';

/** A JSONPath (RFC 9535) selecting the strings to replace in a JSON, YAML or TOML file. */
export interface QueryOptions {
  query: string;
  /** Update every match instead of failing if there is more than one. */
  multiMatch: boolean;
}

export type Location = Array<string | number>;

/** Normalized locations of the strings matched by the query; fails unless there is exactly one (or any with multiMatch). */
export function locate(
  data: unknown,
  options: QueryOptions,
  file: string,
): Array<Location> {
  let nodes;

  try {
    nodes = jsonPath(options.query, data as never);
  } catch (error) {
    throw new UpdaterError(
      `${file}: invalid query "${options.query}": ${(error as Error).message}`,
    );
  }

  if (nodes.length === 0) {
    throw new UpdaterError(`${file}: query "${options.query}" matches nothing`);
  }

  if (nodes.length > 1 && !options.multiMatch) {
    throw new UpdaterError(
      `${file}: query "${options.query}" matches ${nodes.length} values (set "multi-match: true" to update all of them)`,
    );
  }

  return nodes.map(node => {
    if (typeof node.value !== 'string') {
      throw new UpdaterError(
        `${file}: query "${options.query}" matches a value that is not a string (at ${node.location.join('.')})`,
      );
    }

    return node.location;
  });
}

/** Sets `value` at `location` of a plain object tree. */
export function setAt(data: unknown, location: Location, value: string): void {
  let node = data as Record<string | number, unknown>;

  for (const part of location.slice(0, -1)) {
    node = node[part] as Record<string | number, unknown>;
  }

  node[location[location.length - 1] ?? ''] = value;
}
