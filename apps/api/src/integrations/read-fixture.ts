import { readFile } from 'node:fs/promises';

/** Like a parsed HTTP answer, the result is only assumed to have the declared shape. */
export async function readFixture<Response>(file: URL): Promise<Response> {
  return JSON.parse(await readFile(file, 'utf8')) as Response;
}
