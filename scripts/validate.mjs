// Проверка ссылочной целостности контента: npm run validate
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { validateContent } = await server.ssrLoadModule('/src/content/validate.ts')
  const errors = await validateContent()
  if (errors.length) {
    console.error(`Найдено проблем: ${errors.length}\n` + errors.map((e) => `  • ${e}`).join('\n'))
    process.exitCode = 1
  } else {
    console.log('✓ Контент согласован')
  }
} finally {
  await server.close()
}
