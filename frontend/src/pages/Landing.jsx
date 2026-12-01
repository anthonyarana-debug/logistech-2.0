import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Link } from 'react-router-dom'
import { Icon, Logo } from '../components/ui.jsx'
import LandingDemo from './LandingDemo.jsx'
import { landingSamples } from './landingSamples.js'
import './landing.css'

const CargoScene = lazy(() => import('./CargoScene.jsx'))
const moments = [
  { id: 'identify', label: 'Identify', title: 'One box. One identity.', copy: 'Scan the label or look up the internal ID to open the same box record.', state: 'Box identified', icon: 'search' },
  { id: 'receive', label: 'Receive', title: 'Confirm the handoff.', copy: 'Verify the destination branch and record the receipt when the box arrives.', state: 'Receipt confirmed', icon: 'box' },
  { id: 'history', label: 'Trace', title: 'Follow the record.', copy: 'See the receipt in the web history with the original box ID, branch and time.', state: 'Event in history', icon: 'clock' },
]

function Carton({ sample }) {
  return (
    <picture className="carton-picture">
      <source media="(max-width: 650px)" srcSet={sample.smallImage} />
      <img src={sample.image} width="1536" height="1024" loading="lazy"
        alt={`LogisTech carton on a conveyor with shipping ID ${sample.id}`} />
    </picture>
  )
}

function TraceStory({ branch }) {
  const story = useRef(null)
  const [active, setActive] = useState(0)
  const [modelEnabled, setModelEnabled] = useState(false)
  const sample = landingSamples[branch]
  useEffect(() => {
    const section = story.current
    let motion
    let cancelled = false
    if (!globalThis.IntersectionObserver) return
    const observer = new globalThis.IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      try {
        const { ScrollTrigger } = await import('gsap/ScrollTrigger')
        if (cancelled) return
        gsap.registerPlugin(ScrollTrigger)
        motion = gsap.matchMedia()
        motion.add('(min-width: 851px) and (prefers-reduced-motion: no-preference)', () => {
          setModelEnabled(true)
          const image = section.querySelector('.carton-picture img')
          const sweep = section.querySelector('.trace-sweep')
          const chapters = section.querySelectorAll('.trace-chapter')
          const activate = (index) => {
            setActive(index)
            gsap.to(image, { scale: [1.14, 1.02, 1.1][index], xPercent: [-3, 0, -2][index], duration: 0.65, overwrite: true })
            if (index === 0) gsap.fromTo(sweep, { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 1150, duration: 0.85, overwrite: true })
            else gsap.set(sweep, { opacity: 0 })
          }
          chapters.forEach((chapter, index) => ScrollTrigger.create({
            trigger: chapter,
            start: 'top 65%',
            end: 'bottom 65%',
            onEnter: () => activate(index),
            onEnterBack: () => activate(index),
          }))
          return () => {
            gsap.killTweensOf([image, sweep])
            gsap.set([image, sweep], { clearProps: 'all' })
            if (!cancelled) {
              setModelEnabled(false)
              setActive(0)
            }
          }
        })
      } catch {
        // All three chapters and the static photograph remain available.
      }
    }, { rootMargin: '128px' })
    observer.observe(section.querySelector('.trace-figure-media'))
    return () => {
      cancelled = true
      observer.disconnect()
      motion?.revert()
    }
  }, [])

  return (
    <section className="trace-story" id="workflow" ref={story} aria-labelledby="workflow-title">
      <div className="trace-wrap trace-story-heading">
        <p className="trace-kicker">The workflow</p>
        <h2 id="workflow-title">Follow the box.</h2>
      </div>
      <div className="trace-wrap trace-story-grid">
        <figure className="trace-figure">
          <div className="trace-figure-media">
            <Carton sample={sample} />
            <span className="trace-sweep" aria-hidden="true" />
            {modelEnabled && <Suspense fallback={null}>
              <CargoScene key={branch} stage={active} boxId={sample.id} branch={branch} />
            </Suspense>}
          </div>
          <div className="trace-model-controls" role="group" aria-label="Follow the box">
            {moments.map((moment, index) => <button type="button" key={moment.id}
              aria-pressed={active === index} onClick={() => setActive(index)}>{moment.label}</button>)}
          </div>
          <figcaption className="trace-stage" aria-hidden="true">
            <span className="trace-id">{sample.id}</span><span>{moments[active].state}</span>
            <Icon name={moments[active].icon} />
          </figcaption>
        </figure>
        <div>
          {moments.map((moment, index) => (
            <article className="trace-chapter" id={moment.id} key={moment.id}>
              <p className="trace-kicker"><span>0{index + 1}</span> {moment.label}</p>
              <h3>{moment.title}</h3>
              <p>{moment.copy}</p>
              <span className="trace-id"><Icon name={moment.icon} /> {sample.id} <span>·</span> {moment.state}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const [branch, setBranch] = useState('Callao')
  return (
    <div className="trace-launch">
      <a className="skip-link" href="#contenido">Skip to content</a>
      <header className="trace-header">
        <div className="trace-wrap trace-header-inner">
          <Link to="/" aria-label="LogisTech home"><Logo /></Link>
          <nav aria-label="Main navigation">
            <a className="trace-top-link" href="#workflow">How it works</a>
            <Link className="trace-sign-in" to="/login">Sign in <span aria-hidden="true">→</span></Link>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex="-1">
        <section className="trace-hero" aria-labelledby="launch-title">
          <div className="trace-wrap">
            <div className="trace-hero-intro">
              <div>
                <p className="trace-kicker"><span className="trace-dot" /> Warehouse traceability</p>
                <h1 id="launch-title">Every box <span>leaves a trace.</span></h1>
              </div>
              <div className="trace-hero-aside">
                <p>Warehouse software to identify boxes, record arrivals and trace every handoff.</p>
                <a href="#demo" onClick={() => globalThis.requestAnimationFrame(() =>
                  document.querySelector('#demo input[name="branch"]:checked')?.focus({ preventScroll: true }))}>
                  Try the demo <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>
            <LandingDemo branch={branch} onBranchChange={setBranch} />
          </div>
        </section>
        <nav className="trace-waypoints" aria-label="Traceability steps">
          <div className="trace-wrap">
            {moments.map((moment, index) => <a href={'#' + moment.id} key={moment.id}>
              <span>0{index + 1}</span>{moment.label}<span aria-hidden="true">↘</span>
            </a>)}
          </div>
        </nav>
        <TraceStory branch={branch} />
      </main>
      <footer className="trace-footer">
        <div className="trace-wrap"><Link to="/" aria-label="LogisTech home"><Logo compact /></Link>
          <Link to="/estado">Service status <span aria-hidden="true">↗</span></Link>
        </div>
      </footer>
    </div>
  )
}
