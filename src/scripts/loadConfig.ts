import * as fs from 'node:fs';
import * as toml from '@iarna/toml';
import type { Config } from '@/src/types/global';

const source = fs.readFileSync('./src/config.toml', 'utf-8');
const config = toml.parse(source.replace(/\r\n/g, '\n')) as Config;

global.config = config;
