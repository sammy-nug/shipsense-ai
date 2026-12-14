import React, { useCallback, useEffect, useState } from 'react';
import { events, invoke, router } from '@forge/bridge';

const styles = {
  page: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: '#172B4D',
    padding: '20px',
    background: '#FFFFFF',
    minHeight: '100vh'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
    marginBottom: '18px'
  },
  title: {
    fontSize: '19px',
    fontWeight: 700,
    margin: 0
  },
  muted: {
    color: '#626F86',
    fontSize: '12px',
    lineHeight: 1.6
  },
  card: {
    border: '1px solid #DFE1E6',
    borderRadius: '8px',
    padding: '15px',
    marginBottom: '14px'
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 700,
    margin: '0 0 12px'
  },
  button: {
    border: '1px solid #B3BAC5',
    borderRadius: '5px',
    padding: '7px 11px',
    background: '#FFFFFF',
    color: '#172B4D',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '12px'
  },
  link: {
    color: '#0052CC',
    fontWeight: 700,
    cursor: 'pointer',
    border: 0,
    background: 'none',
    padding: 0,
    textAlign: 'left'
  }
};

const statusStyles = {
  Blocked: { background: '#FFEBE6', color: '#BF2600' },
  'At Risk': { background: '#FFF0B3', color: '#7F5F01' },
  Completed: { background: '#E3FCEF', color: '#006644' },
  'No immediate risks': { background: '#DEEBFF', color: '#0747A6' }
};

function StatusPill({ status }) {
  const colors = statusStyles[status] || statusStyles['At Risk'];

  return (
    <span
      style={{
        display: 'inline-block',
        borderRadius: '20px',
        padding: '5px 10px',
        fontSize: '11px',
        fontWeight: 700,
        ...colors
      }}
    >
      {status}
    </span>
  );
}

function Detail({ label, value }) {
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ ...styles.muted, marginBottom: '3px' }}>
        {label}
      </div>
      <div style={{ fontSize: '13px', fontWeight: 600 }}>
        {value || 'Not available'}
      </div>
    </div>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('getIssueInsights');

      if (!result?.issue || !result?.assessment) {
        throw new Error('ShipSense could not retrieve a valid issue assessment.');
      }

      setData(result);
    } catch (err) {
      setError(err?.message || 'Unable to load ShipSense issue insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();

    let active = true;
    let subscription;

    events.on('JIRA_ISSUE_CHANGED', () => {
      if (active) {
        loadInsights();
      }
    }).then((result) => {
      if (active) {
        subscription = result;
      } else {
        result.unsubscribe();
      }
    }).catch((err) => {
      console.error('Unable to subscribe to Jira issue changes:', err);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [loadInsights]);

  const openIssue = (issueKey) => {
    router.open({
      target: 'issue',
      issueKey
    });
  };

  const renderDependency = (dependency) => (
    <div
      key={`${dependency.key}-${dependency.relationship}`}
      style={{
        padding: '11px 0',
        borderBottom: '1px solid #EBECF0'
      }}
    >
      <button
        type="button"
        style={styles.link}
        onClick={() => openIssue(dependency.key)}
      >
        {dependency.key}
      </button>

      <div style={{ fontSize: '12px', marginTop: '4px' }}>
        {dependency.summary}
      </div>

      <div style={styles.muted}>
        {dependency.relationship} · {dependency.status}
      </div>
    </div>
  );

  if (loading && !data) {
    return (
      <main style={styles.page} role="status" aria-live="polite">
        <p>Loading ShipSense issue insights...</p>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main style={styles.page}>
        <h2 style={styles.title}>ShipSense AI</h2>
        <p role="alert" style={{ color: '#BF2600', fontSize: '13px' }}>
          {error}
        </p>
        <button type="button" style={styles.button} onClick={loadInsights}>
          Try again
        </button>
      </main>
    );
  }

  if (!data) {
    return (
      <main style={styles.page}>
        <p>No issue information is currently available.</p>
      </main>
    );
  }

  const { issue, assessment, dependencies } = data;

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>ShipSense AI</h1>
          <p style={{ ...styles.muted, margin: '4px 0 0' }}>
            Issue delivery insights
          </p>
        </div>

        <button
          type="button"
          style={styles.button}
          onClick={loadInsights}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      {error && (
        <div
          role="alert"
          style={{
            ...styles.card,
            background: '#FFEBE6',
            color: '#BF2600',
            fontSize: '12px'
          }}
        >
          Refresh failed: {error}. Displaying the previous assessment.
        </div>
      )}

      <section style={styles.card}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <div>
            <div style={{ fontSize: '12px', color: '#626F86' }}>
              {issue.key} · {issue.issueType}
            </div>
            <h2 style={{
              fontSize: '15px',
              lineHeight: 1.5,
              margin: '5px 0'
            }}>
              {issue.summary}
            </h2>
          </div>

          <StatusPill status={assessment.status} />
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          gap: '12px',
          marginTop: '15px'
        }}>
          <Detail label="Jira status" value={issue.status} />
          <Detail label="Priority" value={issue.priority} />
          <Detail label="Assignee" value={issue.assignee} />
          <Detail label="Due date" value={issue.dueDate || 'Not set'} />
        </div>
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Risk assessment</h2>

        {assessment.reasons.length > 0 ? (
          assessment.reasons.map((reason, index) => (
            <div
              key={`${reason}-${index}`}
              style={{
                fontSize: '12px',
                lineHeight: 1.6,
                padding: '7px 0',
                borderBottom: '1px solid #EBECF0'
              }}
            >
              {reason}
            </div>
          ))
        ) : (
          <p style={styles.muted}>
            {issue.isCompleted
              ? 'This issue is complete.'
              : 'No immediate issue-level risks were detected from the available Jira data.'}
          </p>
        )}
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Recommended action</h2>
        <p style={{ fontSize: '13px', lineHeight: 1.7, margin: 0 }}>
          {assessment.recommendedAction}
        </p>
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>
          Dependencies ({dependencies.length})
        </h2>

        {dependencies.length > 0 ? (
          dependencies.map(renderDependency)
        ) : (
          <p style={styles.muted}>
            No linked dependencies were found for this issue.
          </p>
        )}

        {assessment.unknownDependencies.length > 0 && (
          <p style={{ ...styles.muted, marginTop: '12px' }}>
            Some blocking dependency statuses could not be verified. Review
            those Jira issues before making delivery decisions.
          </p>
        )}
      </section>

      <p style={{ ...styles.muted, marginTop: '16px' }}>
        Analysed {new Date(data.analysedAt).toLocaleString()}.
        This is a rule-based issue assessment, not a guarantee of delivery
        success.
      </p>
    </main>
  );
}

export default App;
