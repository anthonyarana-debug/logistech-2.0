import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, ErrorState, Icon, LoadingState, SelectField } from '../components/ui.jsx'
import { useRemote } from '../hooks/useRemote.js'
import { formatDate, formatNumber, t } from '../i18n/index.js'
import './activity.css'

const boxStates = [['REGISTERED', 'Registered'], ['RECEIVED', 'Received'], ['REJECTED', 'Rejected']]
const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' })
const dayLabel = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

function DailyReceipts({ days }) {
  const peak = Math.max(1, ...days.map(day => day.count))
  return (
    <section className="activity-paper" aria-labelledby="daily-receipts">
      <header><h2 id="daily-receipts">Receipts by day</h2><p>Last 7 days · Lima time</p></header>
      <ol className="activity-columns">
        {days.map(day => <li key={day.day}>
          <span className="activity-column-count">{formatNumber(day.count)}</span>
          <div className="activity-column-track" aria-hidden="true">
            <div style={{ height: `${(day.count / peak) * 100}%` }} />
          </div>
          <time dateTime={day.day} aria-label={dayLabel.format(new Date(day.day))}>{dateLabel.format(new Date(day.day))}</time>
        </li>)}
      </ol>
      {days.every(day => day.count === 0) && <p className="activity-note">No receipts were recorded in this period.</p>}
    </section>
  )
}

function BranchReceipts({ branches }) {
  const peak = branches[0]?.count || 1
  return <section className="activity-paper" aria-labelledby="branch-receipts">
    <header><h2 id="branch-receipts">Receipts by branch</h2><p>Top 8 branches · Last 7 days</p></header>
    {branches.length ? <ol className="activity-branches">
      {branches.map(branch => <li key={branch.id}>
        <div><div><strong>{branch.branch}</strong><small>{branch.company}</small></div><b>{formatNumber(branch.count)}</b></div>
        <progress value={branch.count} max={peak} aria-label={`Receipts at ${branch.branch}`} />
      </li>)}
    </ol> : <p className="activity-note">Branch totals appear after the first receipt.</p>}
  </section>
}

function RecentEvents({ events }) {
  return <section className="activity-paper activity-events" aria-labelledby="recent-events">
    <header><div><h2 id="recent-events">Recent trace events</h2><p>Latest activity in this scope</p></div>
      <Link to="/app/history" className="text-link">Open history <Icon name="arrow" /></Link>
    </header>
    {events.length ? <ol>
      {events.map(event => <li key={event.id}>
        <span className="activity-event-icon"><Icon name={event.type === 'RECEIPT_RECORDED' ? 'check' : 'box'} /></span>
        <div><strong>{t(`trace_event_${event.type}`)}</strong>
          <Link to={`/app/history?box=${event.box}`}>{event.internal_id}</Link></div>
        <span>{event.branch}</span><time dateTime={event.at}>{formatDate(event.at)}</time>
      </li>)}
    </ol> : <EmptyState title="No trace events in this scope." />}
  </section>
}

export default function ActivityDashboard({ tenant }) {
  const [branch, setBranch] = useState('')
  const activity = useRemote('/overview/activity/', { company: tenant.company, branch })
  const data = activity.data
  const total = data ? Object.values(data.box_status).reduce((sum, count) => sum + count, 0) : null

  return <div className="activity-board">
    <header className="activity-header">
      <div><p className="eyebrow">Operations overview</p><h1>Global operations</h1>
        <p className="activity-scope">{tenant.companyName}</p></div>
      <div className="activity-header-actions">
        {tenant.company && <SelectField label="Branch scope" placeholder="All branches"
          value={branch} options={tenant.refs.data?.branches || []} onChange={e => setBranch(e.target.value)} />}
        <Button type="button" variant="secondary" onClick={activity.reload} disabled={activity.loading}>Refresh</Button>
        <Link className="button button-dark" to="/app/cajas">Go to boxes <Icon name="arrow" /></Link>
      </div>
    </header>
    {activity.loading ? <LoadingState /> : activity.error ? <ErrorState error={activity.error} onRetry={activity.reload} /> : data && <>
      <section className="activity-tally" aria-label="Boxes by status">
        <div className="activity-total"><span>Boxes in scope</span><b>{formatNumber(total)}</b></div>
        <div className="activity-statuses">
          {boxStates.map(([status, label]) => <div key={status}>
            <span><i className={`activity-mark activity-mark-${status.toLowerCase()}`} />{label}</span>
            <b>{formatNumber(data.box_status[status])}</b>
          </div>)}
        </div>
        <time dateTime={data.as_of}>Updated {formatDate(data.as_of)} · Lima</time>
      </section>
      <div className="activity-grid">
        <DailyReceipts days={data.daily_receipts} />
        <BranchReceipts branches={data.branch_receipts} />
      </div>
      <RecentEvents events={data.recent_events} />
    </>}
  </div>
}
