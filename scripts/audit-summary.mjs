// Сжимает отчёт Lighthouse до короткой сводки для агента: оценки категорий и
// проверки с оценкой ниже порога. Полный отчёт остаётся в артефакте прогона.
import { readFileSync } from 'node:fs'

const THRESHOLD = 0.9
const report = JSON.parse(readFileSync(process.argv[2], 'utf8'))

const categories = Object.values(report.categories ?? {}).map((category) => ({
  id: category.id,
  title: category.title,
  score: category.score,
}))

const findings = []
for (const category of Object.values(report.categories ?? {})) {
  for (const ref of category.auditRefs ?? []) {
    const audit = report.audits?.[ref.id]
    if (!audit || audit.score === null || audit.score === undefined) continue
    if (ref.weight === 0 || audit.score >= THRESHOLD) continue
    findings.push({
      id: audit.id,
      category: category.id,
      title: audit.title,
      score: audit.score,
      value: audit.displayValue ?? null,
    })
  }
}
findings.sort((a, b) => a.score - b.score)

const summary = {
  training: report.training === true,
  url: report.finalDisplayedUrl ?? report.requestedUrl ?? null,
  fetchTime: report.fetchTime ?? null,
  lighthouseVersion: report.lighthouseVersion ?? null,
  runtimeError: report.runtimeError?.message ?? null,
  categories,
  findings: findings.slice(0, 15),
}

process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
