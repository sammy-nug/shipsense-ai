import React, { useCallback, useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';

const styles = {
  page: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: '#172B4D',
    padding: '28px',
    maxWidth: '1200px',
    margin: '0 auto',
    background: '#F7F8FA',
    minHeight: '100vh'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '28px'
  },
  eyebrow: {
    color: '#6554C0',
    fontSize: '12px',
    fontWeight: 700,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    marginBottom: '7px'
  },
  heading: {
    fontSize: '28px',
    fontWeight: 750,
    margin: '0 0 7px'
  },
  muted: {
    color: '#6B778C',
    fontSize: '13px'
  },
  button: {
    background: '#6554C0',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '7px',
    padding: '11px 17px',
    fontSize: '13px',
    fontWeight: 650,
    cursor: 'pointer'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '15px',
    marginBottom: '26px'
  },
  card: {
    background: '#FFFFFF',
    border: '1px solid #DFE1E6',
    borderRadius: '10px',
    padding: '19px',
    minWidth: 0
  },
  cardLabel: {
    color: '#6B778C',
    fontSize: '12px',
    fontWeight: 600,
    marginBottom: '13px'
  },
  cardValue: {
    fontSize: '30px',
    fontWeight: 750,
    lineHeight: 1.2
  },
  section: {
    background: '#FFFFFF',
    border: '1px solid #DFE1E6',
    borderRadius: '10px',
    padding: '20px',
    marginBottom: '20px'
  },
  sectionTitle: {
    fontSize: '17px',
    fontWeight: 700,
    margin: '0 0 5px'
  },
  riskRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '15px',
    padding: '15px 0',
    borderBottom: '1px solid #EBECF0'
  },
  riskKey: {
    color: '#6554C0',
    fontWeight: 700,
    fontSize: '12px',
    marginBottom: '5px'
  },
  riskTitle: {
    fontWeight: 650,
    fontSize: '14px',
    marginBottom: '5px'
  },
  pill: {
    fontSize: '11px',
    fontWeight: 700,
    padding: '5px 9px',
    borderRadius: '20px',
    whiteSpace: 'nowrap'
  }
};

const metricCards = [
  { key: 'totalIssues', label: 'Issues analysed', color: '#172B4D' },
  { key: 'openIssues', label: 'Open issues', color: '#0052CC' },
  { key: 'completedIssues', label: 'Completed', color: '#00875A' },
  { key: 'overdueIssues', label: 'Overdue', color: '#DE350B' },
  { key: 'highPriorityOpenIssues', label: 'High priority open', color: '#FF8B00' },
  { key: 'unassignedOpenIssues', label: 'Unassigned', color: '#6554C0' },
  { key: 'blockedIssues', label: 'Blocked', color: '#BF2600' }
];

function SeverityPill({ severity }) {
  const colors = {
    high: { background: '#FFEBE6', color: '#BF2600' },
    medium: { background: '#FFF0B3', color: '#7F5F01' },
    low: { background: '#E3FCEF', color: '#006644' }
  };

  return (
    <span style={{
      ...styles.pill,
      ...(colors[severity] || colors.medium)
    }}>
      {(severity || 'medium').toUpperCase()}
    </span>
  );
}

function App() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('getDeliveryOverview');
      setOverview(result);
    } catch (err) {
      console.error('ShipSense dashboard error:', err);
      setError(
        err.message || 'Unable to load Jira delivery information.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.eyebrow}>SHIP SENSE AI / DELIVERY INTELLIGENCE</div>
          <h1 style={styles.heading}>Delivery overview</h1>
          <div style={styles.muted}>
            Understand delivery risks before they affect your release.
          </div>
        </div>

        <button
          type="button"
          style={{
            ...styles.button,
            opacity: loading ? 0.65 : 1
          }}
          onClick={loadOverview}
          disabled={loading}
        >
          {loading ? 'Analysing...' : '↻ Refresh analysis'}
        </button>
      </header>

      {loading && !overview && (
        <section style={styles.section}>
          <p>Connecting to Jira and analysing your issues...</p>
        </section>
      )}

      {error && (
        <section style={{
          ...styles.section,
          borderColor: '#FFBDAD',
          background: '#FFEBE6'
        }}>
          <strong>Unable to load delivery data</strong>
          <p>{error}</p>
          <button type="button" style={styles.button} onClick={loadOverview}>
            Try again
          </button>
        </section>
      )}

      {overview && (
        <>
          <section style={styles.grid}>
            {metricCards.map((metric) => (
              <article key={metric.key} style={styles.card}>
                <div style={styles.cardLabel}>{metric.label}</div>
                <div style={{
                  ...styles.cardValue,
                  color: metric.color
                }}>
                  {overview[metric.key] ?? 0}
                </div>
              </article>
            ))}
          </section>

          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Delivery risk findings</h2>
            <p style={styles.muted}>
              Potential issues identified from Jira data. Review each finding
              before making delivery decisions.
            </p>

            {overview.risks?.length > 0 ? (
              overview.risks.map((risk, index) => (
                <div
                  key={`${risk.issueKey}-${risk.type}-${index}`}
                  style={styles.riskRow}
                >
                  <div style={{ flex: 1 }}>
                    <div style={styles.riskKey}>{risk.issueKey}</div>
                    <div style={styles.riskTitle}>{risk.summary}</div>
                    <div style={styles.muted}>
                      {risk.type} · {risk.description}
                    </div>
                    <div style={{
                      ...styles.muted,
                      marginTop: '6px'
                    }}>
                      Status: {risk.status} · Assignee: {risk.assignee}
                    </div>
                  </div>
                  <SeverityPill severity={risk.severity} />
                </div>
              ))
            ) : (
              <p style={{ color: '#00875A', fontWeight: 600 }}>
                No risk findings were identified in the analysed issues.
              </p>
            )}

            {overview.risks?.length === 30 && (
              <p style={styles.muted}>
                Showing the first 30 risk findings.
              </p>
            )}
          </section>

          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Analysis information</h2>
            <p style={styles.muted}>
              Analysed {overview.totalIssues} Jira issues.
              {overview.hasMoreIssues
                ? ` The analysis reached its ${overview.sampleLimit}-issue limit; additional issues may exist.`
                : ' No additional pages were reported by Jira.'}
            </p>
            <p style={styles.muted}>
              Last analysed: {new Date(overview.analysedAt).toLocaleString()}
            </p>
            <p style={styles.muted}>
              Risk assessments are rule-based indicators, not predictions
              or guarantees about release outcomes.
            </p>
          </section>
        </>
      )}
    </main>
  );
}

export default App;
