import React, { useCallback, useEffect, useState } from 'react';
import { invoke, router } from '@forge/bridge';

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
  projectSelector: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginTop: '16px',
    maxWidth: '320px'
  },
  projectLabel: {
    color: '#42526E',
    fontSize: '12px',
    fontWeight: 650
  },
  projectSelect: {
    background: '#FFFFFF',
    color: '#172B4D',
    border: '1px solid #C1C7D0',
    borderRadius: '7px',
    padding: '10px 12px',
    fontSize: '13px',
    width: '100%',
    cursor: 'pointer'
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
  },
  recommendationCard: {
    padding: '16px',
    border: '1px solid #DFE1E6',
    borderRadius: '8px',
    marginTop: '13px',
    background: '#FFFFFF'
  },
  recommendationTitle: {
    fontSize: '14px',
    fontWeight: 700,
    marginBottom: '7px'
  },
  evidenceBox: {
    background: '#F4F5F7',
    padding: '10px',
    borderRadius: '6px',
    marginTop: '10px',
    fontSize: '12px',
    color: '#42526E'
  }
};

const metricCards = [
  { key: 'totalIssues', label: 'Issues analysed', color: '#172B4D' },
  { key: 'openIssues', label: 'Open issues', color: '#0052CC' },
  { key: 'completedIssues', label: 'Completed', color: '#00875A' },
  { key: 'overdueIssues', label: 'Overdue', color: '#DE350B' },
  { key: 'highPriorityOpenIssues', label: 'High priority open', color: '#FF8B00' },
  { key: 'unassignedOpenIssues', label: 'Unassigned', color: '#6554C0' },
  { key: 'blockedIssues', label: 'Blocked', color: '#BF2600' },
  { key: 'blockingIssues', label: 'Blocking other issues', color: '#FF8B00' },
  { key: 'highImpactBlockers', label: 'High-impact blockers', color: '#DE350B' }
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
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('10202');
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [error, setError] = useState('');
  const [projectError, setProjectError] = useState('');

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true);
    setProjectError('');

    try {
      const result = await invoke('getAccessibleProjects');
      const availableProjects = result || [];

      setProjects(availableProjects);

      if (!availableProjects.some(
        (project) => String(project.id) === '10202'
      )) {
        setProjectError(
          'ShipSense is not available to your Jira account.'
        );
      }
    } catch (err) {
      console.error('ShipSense project loading error:', err);
      setProjectError(
        err.message || 'Unable to retrieve Jira projects.'
      );
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('getDeliveryOverview', {
        projectId: selectedProjectId
      });
      setOverview(result);
    } catch (err) {
      console.error('ShipSense dashboard error:', err);
      setError(
        err.message || 'Unable to load Jira delivery information.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!projectsLoading && !projectError && projects.length > 0) {
      loadOverview();
    }
  }, [projectsLoading, projectError, projects, loadOverview]);

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={styles.eyebrow}>SHIP SENSE AI / DELIVERY INTELLIGENCE</div>
          <h1 style={styles.heading}>Delivery overview</h1>
          <div style={styles.muted}>
            Understand delivery risks before they affect your release.
          </div>
          <div style={styles.projectSelector}>
            <label
              htmlFor="project-select"
              style={styles.projectLabel}
            >
              Jira project
            </label>

            <select
              id="project-select"
              style={styles.projectSelect}
              value={selectedProjectId}
              onChange={(event) => {
                setProjectError('');
                setSelectedProjectId(event.target.value);
              }}
              disabled={projectsLoading || projects.length === 0}
            >
              {projects.map((project) => (
                <option key={project.id} value={String(project.id)}>
                  {project.name} ({project.key})
                </option>
              ))}
            </select>

            {projectsLoading && (
              <div style={styles.muted}>Loading projects...</div>
            )}

            {projectError && (
              <div style={{ ...styles.muted, color: '#DE350B' }}>
                {projectError}
              </div>
            )}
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

          {overview.releaseReadiness && (
            <section style={styles.section}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '18px'
              }}>
                <div>
                  <h2 style={styles.sectionTitle}>
                    Release readiness
                  </h2>
                  <p style={styles.muted}>
                    Assessment based on current Jira delivery risks.
                  </p>
                </div>

                <div style={{ textAlign: 'right' }}>
                  {overview.releaseReadiness.score !== null ? (
                    <div style={{
                      fontSize: '34px',
                      fontWeight: 800,
                      color:
                        overview.releaseReadiness.score >= 80
                          ? '#00875A'
                          : overview.releaseReadiness.score >= 50
                            ? '#FF8B00'
                            : '#BF2600'
                    }}>
                      {overview.releaseReadiness.score}/100
                    </div>
                  ) : (
                    <div style={{
                      fontSize: '20px',
                      fontWeight: 700,
                      color: '#6B778C'
                    }}>
                      Not assessed
                    </div>
                  )}
                  <span style={{
                    ...styles.pill,
                    background:
                      overview.releaseReadiness.status === 'Ready'
                        ? '#E3FCEF'
                        : overview.releaseReadiness.status === 'At Risk'
                          ? '#FFF0B3'
                          : overview.releaseReadiness.status === 'Not Ready'
                            ? '#FFEBE6'
                            : '#F4F5F7',
                    color:
                      overview.releaseReadiness.status === 'Ready'
                        ? '#006644'
                        : overview.releaseReadiness.status === 'At Risk'
                          ? '#7F5F01'
                          : overview.releaseReadiness.status === 'Not Ready'
                            ? '#BF2600'
                            : '#42526E'
                  }}>
                    {overview.releaseReadiness.status.toUpperCase()}
                  </span>
                </div>
              </div>

              {overview.releaseReadiness.score !== null && (
                <div style={{
                  height: '10px',
                  background: '#EBECF0',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  marginBottom: '22px'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${overview.releaseReadiness.score}%`,
                    background:
                      overview.releaseReadiness.score >= 80
                        ? '#00875A'
                        : overview.releaseReadiness.score >= 50
                          ? '#FF8B00'
                          : '#BF2600',
                    borderRadius: '10px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              )}

              {!overview.releaseReadiness.analysisComplete && (
                <p style={{
                  ...styles.muted,
                  padding: '10px',
                  background: '#FFF0B3',
                  borderRadius: '6px',
                  marginBottom: '16px'
                }}>
                  Partial analysis: the assessment covers the first
                  {` ${overview.sampleLimit} `}
                  issues only. Additional Jira issues may exist, so the
                  readiness score may change when the full project is analysed.
                </p>
              )}

              <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>
                Factors affecting readiness
              </h3>

              {overview.releaseReadiness.factors.length > 0 ? (
                overview.releaseReadiness.factors.map((factor) => (
                  <div
                    key={factor.label}
                    style={{
                      padding: '12px 0',
                      borderBottom: '1px solid #EBECF0'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}>
                      <strong style={{ fontSize: '13px' }}>
                        {factor.label} ({factor.count})
                      </strong>
                      <span style={{
                        color: '#BF2600',
                        fontSize: '12px',
                        fontWeight: 700
                      }}>
                        -{factor.scoreImpact} points
                      </span>
                    </div>
                    <p style={{
                      ...styles.muted,
                      margin: '5px 0 0'
                    }}>
                      {factor.action}
                    </p>
                  </div>
                ))
              ) : (
                <p style={styles.muted}>
                  {overview.totalIssues === 0
                    ? 'No Jira issues were available to assess.'
                    : 'No active delivery risks were identified in the analysed issues.'}
                </p>
              )}

              <p style={{
                ...styles.muted,
                marginTop: '16px'
              }}>
                This is a rule-based indicator, not a guarantee of release
                success. Review the underlying Jira issues before making
                release decisions.
              </p>
            </section>
          )}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>
              Prioritized delivery recommendations
            </h2>

            <p style={styles.muted}>
              Recommended actions generated from the evidence found in your
              Jira project.
            </p>

            {overview.deliveryRecommendations?.length > 0 ? (
              overview.deliveryRecommendations.map((recommendation) => {
                const priorityColors = {
                  Critical: {
                    background: '#FFEBE6',
                    color: '#BF2600'
                  },
                  High: {
                    background: '#FFF0B3',
                    color: '#7F5F01'
                  },
                  Medium: {
                    background: '#DEEBFF',
                    color: '#0747A6'
                  },
                  Low: {
                    background: '#E3FCEF',
                    color: '#006644'
                  }
                };

                return (
                  <article
                    key={recommendation.id}
                    style={styles.recommendationCard}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}>
                      <h3 style={styles.recommendationTitle}>
                        {recommendation.title}
                      </h3>

                      <span style={{
                        ...styles.pill,
                        ...(priorityColors[recommendation.priority] ||
                          priorityColors.Medium)
                      }}>
                        {recommendation.priority.toUpperCase()} ACTION
                      </span>
                    </div>

                    <p style={styles.muted}>
                      {recommendation.explanation}
                    </p>

                    <div style={{
                      fontSize: '13px',
                      fontWeight: 650,
                      marginTop: '10px'
                    }}>
                      Recommended action
                    </div>

                    <p style={{ fontSize: '13px', lineHeight: 1.6 }}>
                      {recommendation.action}
                    </p>

                    <div style={styles.evidenceBox}>
                      <strong>Supporting Jira evidence</strong>

                      {recommendation.evidence.map((item, index) => (
                        <div
                          key={`${item.issueKey}-${item.linkedIssueKey || ''}-${index}`}
                          style={{ marginTop: '8px' }}
                        >
                          <a
                            href="#"
                            onClick={(event) => {
                              event.preventDefault();
                              router.open({
                                target: 'issue',
                                issueKey: item.issueKey
                              });
                            }}
                            style={{
                              color: '#0052CC',
                              fontWeight: 700,
                              textDecoration: 'none'
                            }}
                          >
                            {item.issueKey}
                          </a>
                          {' — '}
                          {item.summary}

                          {item.linkedIssueKey && (
                            <div>
                              Linked issue:{' '}
                              <a
                                href="#"
                                onClick={(event) => {
                                  event.preventDefault();
                                  router.open({
                                    target: 'issue',
                                    issueKey: item.linkedIssueKey
                                  });
                                }}
                                style={{
                                  color: '#0052CC',
                                  fontWeight: 700,
                                  textDecoration: 'none'
                                }}
                              >
                                {item.linkedIssueKey}
                              </a>
                              {item.linkedIssueSummary
                                ? ` — ${item.linkedIssueSummary}`
                                : ''}
                            </div>
                          )}

                          <div>{item.detail}</div>
                        </div>
                      ))}

                      {recommendation.evidenceCount > 5 && (
                        <p>
                          Showing 5 of {recommendation.evidenceCount} evidence
                          items.
                        </p>
                      )}

                      <div style={{ marginTop: '9px' }}>
                        Affected issues: {recommendation.affectedIssues}
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <p style={{ color: '#00875A', fontWeight: 600 }}>
                {overview.totalIssues === 0
                  ? 'No Jira issues were available to generate recommendations.'
                  : 'No delivery recommendations at this time. Your analysed issues have no detected risks requiring action.'}
              </p>
            )}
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
                    {risk.linkedIssueKey && (
                      <div style={{
                        ...styles.muted,
                        marginTop: '6px',
                        padding: '8px',
                        background: '#F4F5F7',
                        borderRadius: '6px'
                      }}>
                        <strong>Dependency:</strong> {risk.relationship} {risk.linkedIssueKey}
                        <br />
                        <strong>Linked issue:</strong> {risk.linkedIssueSummary}
                        <br />
                        <strong>Linked status:</strong> {risk.linkedIssueStatus}
                      </div>
                    )}
                    {risk.affectedIssueKeys?.length > 0 && (
                      <div style={{
                        ...styles.muted,
                        marginTop: '6px',
                        padding: '8px',
                        background: '#FFF0B3',
                        borderRadius: '6px'
                      }}>
                        <strong>Affected issues:</strong>{' '}
                        {risk.affectedIssueKeys.join(', ')}
                        <br />
                        <strong>Unfinished issues affected:</strong>{' '}
                        {risk.affectedIssueCount}
                      </div>
                    )}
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
                {overview.totalIssues === 0
                  ? 'No Jira issues were available for risk analysis.'
                  : 'No risk findings were identified in the analysed issues.'}
              </p>
            )}

            {(overview.totalRiskFindings || 0) > 30 && (
              <p style={styles.muted}>
                Showing 30 of {overview.totalRiskFindings} risk findings.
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
