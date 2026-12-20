import type { Context } from 'cordis'
import type {} from 'yakumo'
import type {} from '@cordisjs/cli'
import Mocha from 'mocha'
import { globby } from 'globby'

export const inject = ['yakumo', 'std:cli']

export function apply(ctx: Context) {
  ctx.std.cli
    .command('mocha [...packages]', 'Run tests with mocha', { unknownOption: 'allow' })
    .option('-t, --timeout [timeout:integer]', 'Test-case timeout in milliseconds')
    .option('-s, --slow [slow:integer]', '"Slow" test threshold in milliseconds')
    .option('-b, --bail', 'Abort after first failure')
    .option('--retries [retries:integer]', 'Number of times to retry failed tests')
    .action(async ({ args, options }) => {
      await ctx.yakumo.initialize()

      function getFiles(names: string[]) {
        if (!names.length) return ['**/tests/*.spec.ts']
        return names.flatMap((name) => {
          const [folder] = name.split('/', 1)
          name = name.slice(folder.length + 1) || '*'
          return ctx.yakumo.locate(folder, { includeRoot: true }).map((path) => {
            return `${path}/tests/${name}.spec.ts`.slice(1)
          })
        })
      }

      const files = await globby(getFiles(args), {
        cwd: ctx.yakumo.cwd,
        onlyFiles: true,
        ignore: ['**/node_modules/**'],
      })

      // TODO: more mocha options
      const mocha = new Mocha({
        bail: options.bail,
        retries: options.retries,
        slow: options.slow,
        timeout: options.timeout,
      })

      for (const file of files) {
        mocha.addFile(file)
      }

      const runner = mocha.run((failures) => {
        process.exit(failures)
      })

      process.on('SIGINT', () => {
        runner.abort()
      })
    })
}
