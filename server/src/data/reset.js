import { rmSync } from 'node:fs';
import { config } from '../config.js';
rmSync(config.dbFile, { force: true });
console.log('Base de datos borrada. Se vuelve a sembrar al arrancar el servidor.');
