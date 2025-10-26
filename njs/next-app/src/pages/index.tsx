import Head from 'next/head'
import Link from 'next/link'
import styles from '../styles/Home.module.css'
import Header from '../components/multi purpose/header'
import Footer from '../components/multi purpose/footer'
import Icon from '../components/multi purpose/icons'

const tools = [
  { href: 'https://timetain.com', label: 'timetain.com', detail: 'My time management solution', meta: 'TIME / MANAGEMENT', icon: 'clock' as const, accent: 'mint', external: true },
  { href: '/commit', label: 'Commit Creator', detail: 'Shape a dated git command', meta: 'GIT / TIMESTAMP', icon: 'terminal' as const, accent: 'amber', external: false },
  { href: '/svg-creator', label: 'SVG Tile Creator', detail: 'Paint a grid and shape its perspective', meta: 'SVG / TILE DESIGN', icon: 'spark' as const, accent: 'blue', external: false },
  { href: '/svg-slab-creator', label: 'SVG Slab Creator', detail: 'Build a see-through isometric block', meta: 'SVG / BLOCK DESIGN', icon: 'spark' as const, accent: 'blue', external: false },
  { href: '/png-svg-to-ico', label: 'PNG / SVG to ICO', detail: 'Make crisp multi-size icons, locally', meta: 'IMAGE / ICON CONVERTER', icon: 'spark' as const, accent: 'mint', external: false },
  { href: '/timer', label: 'Tooth Timer', detail: 'A calm, visual brushing guide', meta: 'TIMER / ROUTINE', icon: 'tooth' as const, accent: 'mint', external: false },
  { href: '/deepseek-peak', label: 'DeepSeek Peak Clock', detail: 'Peak and off-peak windows in your local time', meta: 'RATES / LIVE CLOCK', icon: 'clock' as const, accent: 'blue', external: false },
  { href: '/openrouter-topup', label: 'OpenRouter Top-Up Sweetspot', detail: 'Find the card top-up that beats the $0.80 minimum fee', meta: 'FEES / VAT CALCULATOR', icon: 'spark' as const, accent: 'violet', external: false },
  { href: '/react-library', label: 'React Library', detail: 'Explore modules across local projects', meta: 'REACT / WORKSPACE ATLAS', icon: 'database' as const, accent: 'amber', external: false },
];

export default function Home() {
  return (
    <div className={styles.container}>
      <Head>
        <title>t3lls Tools</title>
        <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
      </Head>
      <Header title="Tool Index" />
      <main className={styles.main}>
        <section className={styles.intro}>
          <div>
            <span className={styles.eyebrow}>T3LLS TOOL COLLECTION</span>
            <h2>Useful little instruments.</h2>
          </div>
          <p>Small things I built because I want them.</p>
        </section>
        <div className={styles.contentGrid}>
          <aside className={styles.signalPanel}>
            <span className={styles.eyebrow}>WHAT IS THIS?</span>
            <div className={styles.signalStatus}><span className={styles.liveDot} /><strong>these are my tools</strong></div>
            <p className={styles.signalDescription}>
              <span>I hope this selection will still grow significantly.</span>
              <span>Intially built for myself, you might also find then useful.</span>
              <span>Running mostly locally in your browser and open source.</span>
            </p>
            <a className={styles.githubLink} href="https://github.com/tellscode/t3lls-tools" target="_blank" rel="noreferrer">
              <span className={styles.githubIcon}><Icon name="github" size={20} /></span>
              <span><span className={styles.toolMeta}>SOURCE / CODE</span><strong>View on GitHub</strong></span>
              <Icon name="arrow-up-right" size={18} className={styles.toolArrow} />
            </a>
          </aside>
          <section className={styles.toolList} aria-label="Available tools">
            {tools.map((tool, index) => (
              <Link key={tool.href} href={tool.href} className={`${styles.toolCard} ${styles[tool.accent]}`} target={tool.external ? '_blank' : undefined} rel={tool.external ? 'noreferrer' : undefined}>
                <span className={styles.toolNumber}>0{index + 1}</span>
                <span className={styles.toolIcon}><Icon name={tool.icon} size={22} /></span>
                <span className={styles.toolCopy}><span className={styles.toolMeta}>{tool.meta}</span><strong>{tool.label}</strong><span>{tool.detail}</span></span>
                <Icon name="arrow-up-right" size={18} className={styles.toolArrow} />
              </Link>
            ))}
          </section>
        </div>
      </main>
      <Footer left="t3lls / software tools" right="5 workspaces" />
    </div>
  )
}
