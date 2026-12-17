import { afterEach } from 'vitest'
import { type AppOptions, buildApp } from '../src/app.js'

/** Создаёт приложения для теста и закрывает их после каждого теста. */
export function setupApps() {
  const apps: ReturnType<typeof buildApp>[] = []

  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()))
  })

  return function createApp(options?: AppOptions) {
    const app = buildApp(options)
    apps.push(app)
    return app
  }
}

export const introType = {
  id: 'intro',
  title: 'Знакомство',
  description: 'Короткий звонок',
  durationMinutes: 30,
}

export const consultationType = {
  id: 'consultation',
  title: 'Консультация',
  description: '',
  durationMinutes: 60,
}
