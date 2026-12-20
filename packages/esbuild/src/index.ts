import type { Context } from 'cordis'
import type {} from 'yakumo'
import { load } from 'tsconfig-utils'
import dumble from 'dumble'
import type { BuildOptions } from 'esbuild'
import type {} from '@cordisjs/cli'
import z from 'schemastery'

declare module 'yakumo' {
  namespace Yakumo {
    interface Events {
      /**
       * Build the workspace at `path` with esbuild. Calling `next()` runs the build with `options`.
       * @dispatch cascade
       */
      esbuild(path: string, options: BuildOptions, next: () => Promise<void>): Promise<void>
    }
  }
}

export const inject = ['yakumo', 'std:cli']

export interface Config {
  minify: boolean
}

export const Config: z<Config> = z.object({
  minify: z.boolean(),
})

export function apply(ctx: Context, config: Config) {
  ctx.std.cli
    .command('esbuild [...packages]', 'Build packages with esbuild')
    .option('--minify', 'Minify output')
    .action(async ({ args, options }) => {
      await ctx.yakumo.initialize()
      const paths = ctx.yakumo.locate(args)
      await Promise.all(paths.map(async (path) => {
        const cwd = ctx.yakumo.cwd + path
        const tsconfig = await load(cwd).catch(() => null)
        if (!tsconfig) return
        await dumble(cwd, ctx.yakumo.workspaces[path], tsconfig, {
          minify: options.minify ?? config.minify,
          build: async (options, callback) => {
            await ctx.yakumo.cascade('esbuild', path, options, async () => {
              await callback(options)
            })
          },
        })
      }))
    })
}
