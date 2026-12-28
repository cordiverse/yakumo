#!/usr/bin/env node

for (let i = 2; i < process.argv.length; i++) {
  if (!process.argv[i].startsWith('--import')) continue
  const [arg] = process.argv.splice(i, 1)
  let [, path] = arg.split('=')
  if (!path) {
    path = process.argv.splice(i, 1)[0]
  }
  await import(path)
  --i
}

const { Context } = await import('cordis')
const { default: Fs } = await import('@cordisjs/fs')
const { default: NodeFs } = await import('@cordisjs/fs-node')
const { default: Include } = await import('@cordisjs/include')
const { default: Cli } = await import('@cordisjs/cli')

const ctx = new Context()

await ctx.use(Fs)
await ctx.use(NodeFs)
await ctx.use(Cli, {
  name: 'yakumo',
})
const include = await ctx.use(Include, {
  path: './yakumo.yml',
  initial: [
    { id: 'yakumo', name: 'yakumo' },
  ],
})
// commands are registered by the declarations of the config file, which settle asynchronously;
// the failures of the declarations are thrown together, since no logger exporter reports them
await include!.settle()
const index = process.argv.indexOf('--')
if (index >= 0) {
  const { kScriptArgs } = await import('./utils.ts')
  ;(globalThis as any)[kScriptArgs] = process.argv.splice(index + 1)
  process.argv.splice(index, 1)
}
await ctx.std.cli.executeArgv()

export {}
