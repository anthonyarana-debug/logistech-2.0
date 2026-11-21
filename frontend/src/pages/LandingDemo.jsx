import { gsap } from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../components/ui.jsx'
import callao from '../assets/trace-carton.webp'
import ate from '../assets/trace-carton-ate.webp'

const samples = {
  Callao: { id: 'CJ-0168', image: callao, products: ['Temperature sensors', 'Packing tape'] },
  Ate: { id: 'CJ-0247', image: ate, products: ['Sealed canned goods'] },
}
const reducedMotion = () => globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function LandingDemo() {
  const [branch, setBranch] = useState('Callao')
  const [lookup, setLookup] = useState('')
  const [error, setError] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [records, setRecords] = useState({})
  const scene = useRef(null), timeline = useRef(null), event = useRef(null), totals = useRef(null)
  const sample = samples[branch]
  const record = records[branch]
  const receipt = record?.receivedAt

  useEffect(() => () => timeline.current?.kill(), [])
  useLayoutEffect(() => {
    if (!receipt || reducedMotion()) return
    const motion = gsap.timeline()
    motion.fromTo(totals.current, { backgroundColor: '#365235' }, { backgroundColor: 'transparent', duration: 0.65 })
      .fromTo(event.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, clearProps: 'all' }, 0.12)
    return () => motion.revert()
  }, [receipt])

  function scan() {
    if (scanning || record) return
    setError(null)
    const finish = () => {
      setRecords(current => ({ ...current, [branch]: {} }))
      setScanning(false)
      setLookup('')
    }
    if (reducedMotion()) return finish()
    setScanning(true)
    const image = scene.current.querySelector('img')
    const beam = scene.current.querySelector('.scan-beam')
    timeline.current = gsap.timeline({ onComplete: finish })
    timeline.current
      .to(image, { scale: 1.18, duration: 0.64, ease: 'power2.inOut' }, 0)
      .fromTo(beam, { opacity: 1, top: '13%' }, { top: '80%', duration: 0.62, ease: 'power1.inOut' }, 0)
      .to(beam, { opacity: 0, duration: 0.18 })
  }

  function lookupBox(e) {
    e.preventDefault()
    if (lookup.trim().toUpperCase() !== sample.id) {
      setError(`No match at ${branch}. Check the ID on the label and try again.`)
      return
    }
    scan()
  }

  function changeBranch(next) {
    if (next === branch) return
    setLookup('')
    setError(null)
    setBranch(next)
  }

  function confirm() {
    setRecords(current => ({ ...current, [branch]: { receivedAt: new Date() } }))
  }

  function reset() {
    setRecords({})
    setLookup('')
    setError(null)
  }

  return (
    <section className="launch-demo" id="demo" tabIndex={-1} aria-labelledby="launch-demo-title">
      <div className="launch-scan">
        <div className="launch-panel-label"><span className="trace-dot" /> <h2 id="launch-demo-title">Scan station</h2><span className="launch-badge">Demo</span></div>
        <fieldset disabled={scanning}>
          <legend>Branch</legend>
          <div className="launch-branches">
            {Object.keys(samples).map(name => <label key={name}>
              <input type="radio" name="branch" checked={name === branch} onChange={() => changeBranch(name)} />
              <span>{name}</span>
            </label>)}
          </div>
        </fieldset>
        <div className="launch-scan-actions">
          <button type="button" className="trace-btn trace-btn-lime" disabled={scanning} onClick={record ? (receipt ? reset : confirm) : scan}>
            {receipt ? 'Reset demo' : record ? 'Confirm receipt' : scanning ? 'Scanning…' : 'Scan sample box'}
            <Icon name={record ? 'check' : 'search'} />
          </button>
          {!record && (
            <form onSubmit={lookupBox} className="launch-lookup">
              <label htmlFor="demo-internal-id">Or enter internal ID</label>
              <div>
                <input id="demo-internal-id" placeholder={sample.id} value={lookup} maxLength={35}
                  disabled={scanning} aria-invalid={Boolean(error)} aria-describedby={error ? 'demo-id-error' : undefined}
                  onChange={e => { setLookup(e.target.value); setError(null) }} />
                <button type="submit" disabled={scanning}>Find</button>
              </div>
              {error && <p id="demo-id-error" role="alert">{error}</p>}
            </form>
          )}
          {record && !receipt && <p className="launch-hint">{sample.id} identified at {branch}. Confirm when the box arrives.</p>}
          {receipt && <p className="launch-hint">Receipt saved to this demo. Choose a branch or reset to try again.</p>}
        </div>
      </div>

      <figure className={'launch-scene' + (record ? ' launch-identified' : '')} ref={scene} key={branch + (record ? ':found' : ':ready')}>
        <img src={sample.image} alt={`LogisTech carton with internal ID ${sample.id}`} fetchPriority="high" />
        <div className="launch-vignette" aria-hidden="true" />
        <span className="scan-target" aria-hidden="true" />
        <span className="scan-beam" aria-hidden="true" />
        <figcaption><span>{branch} / SAMPLE BOX</span><strong>{sample.id}</strong></figcaption>
      </figure>

      <div className="launch-ops">
        <div className="launch-panel-label"><Icon name="grid" /> <h2>Operations</h2><span>{branch}</span></div>
        <div className="launch-totals" ref={totals} aria-live="polite">
          <div><span>Registered</span><strong>{receipt ? '00' : '01'}</strong></div>
          <div><span>Received</span><strong className="launch-lime">{receipt ? '01' : '00'}</strong></div>
        </div>
        <div className="launch-manifest">
          <p>{record ? 'Identified box' : 'Sample manifest'}</p>
          <strong>{sample.products.join(' · ')}</strong>
          {record && <span>{sample.id} · {branch} · {receipt ? 'Received' : 'Registered'}</span>}
        </div>
        <div className="launch-history">
          <h3>History</h3>
          {!receipt ? <p>Confirmed receipts appear here.</p> : (
            <details ref={event}>
              <summary><Icon name="check" /><span><strong>Receipt recorded</strong><small>{sample.id} · {branch}</small></span></summary>
              <dl>
                <div><dt>Box ID</dt><dd>{sample.id}</dd></div>
                <div><dt>Branch</dt><dd>{branch}</dd></div>
                <div><dt>Product</dt><dd>{sample.products.join(', ')}</dd></div>
                <div><dt>Status</dt><dd>Received</dd></div>
                <div><dt>Time</dt><dd><time dateTime={receipt.toISOString()}>{receipt.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</time></dd></div>
              </dl>
            </details>
          )}
        </div>
        <p className="launch-sr" role="status">{receipt ? `Receipt recorded for ${sample.id} at ${branch}` : ''}</p>
      </div>
    </section>
  )
}
