import type { Lang } from './lib/data'
import type { Page } from './lib/bus'
import { Fast } from './ui/Fast'
import { World } from './ui/World'

export const App = ({ page, lang }: { page: Page; lang: Lang }) =>
  page === 'fast' ? <Fast lang={lang} /> : <World lang={lang} />
