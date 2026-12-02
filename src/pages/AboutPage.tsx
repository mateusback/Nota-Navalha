import { Link } from 'react-router'
import { Logo } from '@/components/layout/Logo'
import { PageHeader } from '@/components/layout/PageHeader'
import { ShortcutsList } from '@/components/settings/ShortcutsDialog'
import { MEMBERS } from '@/data/members'
import { STATUSES } from '@/data/statuses'
import logo from '@/assets/logo.webp'

export function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="Sobre" title={<Logo className="text-[1em]" />} />

      <div className="grid gap-16 lg:grid-cols-[1fr_380px]">
        <div className="space-y-14">
          <div className="prose-falha">
            <p>
              Um diário de jogos feito com calma. Sem rankings infinitos, sem barulho: o que jogamos, o que prometemos
              jogar e onde cada jogo cai na <strong>Nota Navalha</strong>.
            </p>
            <h2>Como funciona a Nota Navalha</h2>
            <p>
              Duas perguntas, dois eixos. No vertical, a <em>qualidade</em>: de A (bom) a J (ruim). No horizontal, o{' '}
              <em>interesse</em>: de 1 (desinteressante) a 10 (interessante). Um jogo pode ser muito bem feito e não
              despertar nada, ou cheio de defeitos e impossível de largar. A nota é a combinação, como <strong>B8</strong>.
            </p>
            <h2>Diário público</h2>
            <p>
              Todo mundo vê os mesmos jogos, notas e promessas. André, Jota e Back arrastam a própria foto no gráfico
              de cada jogo; quem visita deixa o seu voto clicando no gráfico. Dá para baixar tudo em{' '}
              <Link to="/ajustes">Exportar JSON</Link>.
            </p>
          </div>

          <section>
            <h2 className="mb-6 text-2xl">Status</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {STATUSES.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] px-4 py-3">
                  <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                  <span className="text-sm text-ink-100">{s.label}</span>
                  <span className="ml-auto text-xs text-ink-500">{s.description}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-2xl">Atalhos</h2>
            <ShortcutsList />
          </section>
        </div>

        <aside className="space-y-10">
          <img src={logo} alt="Arte da marca Falha" className="w-full rounded-[var(--radius-card)] border border-white/10" />
          <section>
            <h2 className="eyebrow mb-5 font-sans">Quem promete</h2>
            <ul className="flex gap-5">
              {MEMBERS.map((m) => (
                <li key={m.id} className="text-center">
                  <img src={m.avatar} alt="" className="size-16 rounded-full border border-white/10 object-cover" />
                  <p className="mt-2 text-sm text-ink-300">{m.name}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  )
}
