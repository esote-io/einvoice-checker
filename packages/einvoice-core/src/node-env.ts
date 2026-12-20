/** Env for Node.js (tests, CLI, server): rules from ./rules, XML parsed with slimdom. */
import { readFile } from 'node:fs/promises';
import { parseXmlDocument } from 'slimdom';
import type { Env } from './validate.js';

export function nodeEnv(rulesDir = new URL('../rules/', import.meta.url).pathname): Env {
  return {
    loadRuleSet: async (id) => JSON.parse(await readFile(`${rulesDir}${id}.json`, 'utf8')),
    loadSchema: async (id) => JSON.parse(await readFile(`${rulesDir}${id}.json`, 'utf8')),
    parseXml: (xml) => parseXmlDocument(xml),
  };
}
