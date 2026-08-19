// 不依赖 vite/plugin-legacy，直接用 rolldown 的 minify 复现两个问题
// 用法: node scripts-rolldown-direct.mjs
import { rolldown } from 'rolldown';

// 1) mangler 撞名: 外层 obj 与块级 function 声明都被改名为 e
const b1 = await rolldown({ input: new URL('./src/main.js', import.meta.url).pathname });
const { output: o1 } = await b1.generate({ format: 'es', minify: { compress: { target: 'es2015' } } });
console.log('--- mangler collision ---');
console.log(o1[0].code);

// 2) 'use strict' directive 被剥除(包括函数级)
const b2 = await rolldown({ input: new URL('./src/directive.js', import.meta.url).pathname });
const { output: o2 } = await b2.generate({ format: 'es', minify: { compress: { target: 'es2015' } } });
console.log('--- directive stripping ---');
console.log(o2[0].code);
