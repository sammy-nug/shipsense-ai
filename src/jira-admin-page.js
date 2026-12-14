import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

function buildDeliveryRecommendations(risks = []) {
  const recommendationRules = [
    {
      type: 'High-impact blocker',
      id: 'high-impact-blockers',
      priority: 'Critical',
      title: 'Resolve high-impact delivery blockers',
      action: 'Escalate the blocking issue, agree on an owner, and create a recovery plan for the affected work.',
      explanation: 'One issue is preventing multiple unfinished issues from progressing.'
    },
    {
      type: 'Overdue',
      id: 'overdue-issues',
      priority: 'High',
      title: 'Review overdue delivery work',
      action: 'Contact the issue owner, confirm the remaining work, and agree on a realistic completion date.',
      explanation: 'These issues have passed their recorded Jira due dates.'
    },
    {
      type: 'Dependency blocked',
      id: 'blocked-issues',
      priority: 'High',
      title: 'Unblock dependent work',
      action: 'Review the blocking dependency and coordinate with the team responsible for completing it.',
      explanation: 'These issues depend on other unfinished Jira work.'
    },
    {
      type: 'High priority',
      id: 'high-priority-issues',
      priority: 'High',
      title: 'Prioritise unfinished high-priority work',
      action: 'Review the outstanding high-priority issues and confirm which should be addressed first.',
      explanation: 'High-priority issues remain unfinished and may affect delivery objectives.'
    },
    {
      type: 'Blocking another issue',
      id: 'blocking-issues',
      priority: 'High',
      title: 'Review issues holding up other work',
      action: 'Check whether the blocking issue can be completed or whether the dependent work needs an alternative plan.',
      explanation: 'These unfinished issues are preventing other work from progressing.'
    },
    {
      type: 'Unassigned',
      id: 'unassigned-issues',
      priority: 'Medium',
      title: 'Assign owners to outstanding work',
      action: 'Assign a responsible team member to each issue and confirm ownership of the next steps.',
      explanation: 'Open issues without an assignee may lack clear accountability.'
    },
    {
      type: 'Dependency to verify',
      id: 'dependencies-to-verify',
      priority: 'Medium',
      title: 'Verify uncertain dependencies',
      action: 'Open the linked Jira issues and confirm their current status before relying on the dependency assessment.',
      explanation: 'The status of one or more linked issues could not be confirmed.'
    }
  ];

  return recommendationRules
    .map((rule) => {
      const matchingRisks = risks.filter(
        (risk) => risk.type === rule.type
      );

      const uniqueEvidence = [
        ...new Map(
          matchingRisks.map((risk) => [
            `${risk.issueKey}-${risk.linkedIssueKey || ''}-${risk.type}`,
            {
              issueKey: risk.issueKey,
              summary: risk.summary,
              detail: risk.description,
              linkedIssueKey: risk.linkedIssueKey || null,
              linkedIssueSummary: risk.linkedIssueSummary || null
            }
          ])
        ).values()
      ];

      const affectedIssueKeys = new Set();

      uniqueEvidence.forEach((item) => {
        if (item.issueKey) {
          affectedIssueKeys.add(item.issueKey);
        }

        if (item.linkedIssueKey) {
          affectedIssueKeys.add(item.linkedIssueKey);
        }

        if (matchingRisks.some(
          (risk) =>
            risk.type === 'High-impact blocker' &&
            risk.issueKey === item.issueKey
        )) {
          (matchingRisks.find(
            (risk) => risk.issueKey === item.issueKey
          )?.affectedIssueKeys || []).forEach((key) => {
            affectedIssueKeys.add(key);
          });
        }
      });

      return {
        ...rule,
        evidence: uniqueEvidence.slice(0, 5),
        evidenceCount: uniqueEvidence.length,
        affectedIssues: affectedIssueKeys.size
      };
    })
    .filter((recommendation) => recommendation.evidenceCount > 0);
}
const DEFAULT_PROJECT_ID = '10202';
const resolver = new Resolver();

// Retrieve Jira issues visible to the current user and calculate
// delivery indicators from the fields returned by Jira.
async function getDeliveryOverview({
  projectId = DEFAULT_PROJECT_ID,
  useAppAuth = false
} = {}) {
  const selectedProjectId = String(projectId);

  if (!/^\d+$/.test(selectedProjectId)) {
    throw new Error('Invalid Jira project ID.');
  }
  const allIssues = [];
  let nextPageToken;

  // Keep the first version bounded to a maximum of 500 issues.
  const pageSize = 100;
  const maxPages = 5;

  const requestedFields = [
    'summary',
    'status',
    'priority',
    'assignee',
    'duedate',
    'issuetype',
    'created',
    'updated',
    'issuelinks',
    'resolution'
  ];

  const jiraClient = useAppAuth ? api.asApp() : api.asUser();

  try {
    for (let pageNumber = 0; pageNumber < maxPages; pageNumber += 1) {
      const requestBody = {
        jql: `project = ${selectedProjectId} ORDER BY updated DESC`,
        maxResults: pageSize,
        fields: requestedFields
      };

      if (nextPageToken) {
        requestBody.nextPageToken = nextPageToken;
      }

      const response = await jiraClient.requestJira(
        route`/rest/api/3/search/jql`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        }
      );

      if (!response.ok) {
        const errorBody = await response.text();

        console.error(
          'Jira issue search failed:',
          response.status,
          errorBody
        );

        throw new Error(
          `Jira returned an error (${response.status}): ${errorBody}`
        );
      }

      const page = await response.json();
      allIssues.push(...(page.issues || []));

      nextPageToken = page.nextPageToken;

      if (page.isLast || !nextPageToken) {
        break;
      }
    }

    // Use the current date rather than a hard-coded date when
    // identifying overdue work.
    const today = new Date().toISOString().slice(0, 10);

    const overview = {
      totalIssues: allIssues.length,
      openIssues: 0,
      completedIssues: 0,
      overdueIssues: 0,
      highPriorityOpenIssues: 0,
      unassignedOpenIssues: 0,
      blockedIssues: 0,
      blockingIssues: 0,
      highImpactBlockers: 0,
      analysedAt: new Date().toISOString(),
      sampleLimit: pageSize * maxPages,
      hasMoreIssues: Boolean(nextPageToken),
      risks: []
    };

    const blockedIssueKeys = new Set();
    const blockingIssueKeys = new Set();
    const highImpactBlockerKeys = new Set();
    for (const issue of allIssues) {
      const fields = issue.fields || {};
      const status = fields.status || {};
      const statusCategory = status.statusCategory || {};
      const statusName = (status.name || '').toLowerCase();
      const priorityName = (
        fields.priority?.name || ''
      ).toLowerCase();

      const isCompleted =
        statusCategory.key === 'done' ||
        Boolean(fields.resolution);

      if (isCompleted) {
        overview.completedIssues += 1;
      } else {
        overview.openIssues += 1;
      }

      const addRisk = (type, severity, description, details = {}) => {
        overview.risks.push({
          issueKey: issue.key,
          summary: fields.summary || 'Untitled issue',
          type,
          severity,
          description,
          status: status.name || 'Unknown',
          priority: fields.priority?.name || 'Unspecified',
          assignee: fields.assignee?.displayName || 'Unassigned',
          ...details
        });
      };

      if (!isCompleted) {
        const dueDate = fields.duedate;

        if (dueDate && dueDate < today) {
          overview.overdueIssues += 1;

          addRisk(
            'Overdue',
            'high',
            `This issue passed its due date of ${dueDate}.`
          );

        }

        const isHighPriority = [
          'highest',
          'high',
          'critical',
          'blocker'
        ].includes(priorityName);

        if (isHighPriority) {
          overview.highPriorityOpenIssues += 1;

          addRisk(
            'High priority',
            'high',
            'This high-priority issue is not completed.'
          );
        }

        if (!fields.assignee) {
          overview.unassignedOpenIssues += 1;

          addRisk(
            'Unassigned',
            'medium',
            'This open issue has no assigned owner.'
          );
        }

        const links = fields.issuelinks || [];
        const affectedIssueKeys = new Set();

        for (const link of links) {
          const linkType = (link.type?.name || '').toLowerCase();

          if (!linkType.includes('block')) {
            continue;
          }

          let linkedIssue;
          let relationship;

          if (link.inwardIssue) {
            linkedIssue = link.inwardIssue;
            relationship = link.type?.inward || 'is blocked by';
          } else if (link.outwardIssue) {
            linkedIssue = link.outwardIssue;
            relationship = link.type?.outward || 'blocks';
          } else {
            continue;
          }

          const linkedFields = linkedIssue.fields || {};
          const linkedStatus = linkedFields.status || {};
          const linkedStatusCategory = linkedStatus.statusCategory || {};
          const linkedStatusName = linkedStatus.name || 'Unknown';

          const linkedIssueCompleted =
            linkedStatusCategory.key === 'done' ||
            Boolean(linkedFields.resolution);

          const statusKnown =
            Boolean(linkedStatus.name) ||
            Boolean(linkedFields.resolution);

          const isBlockedBy =
            relationship.toLowerCase().includes('blocked by');

          const isBlocking =
            relationship.toLowerCase() === 'blocks' ||
            relationship.toLowerCase().endsWith(' blocks');

          const riskDetails = {
            linkedIssueKey: linkedIssue.key,
            linkedIssueSummary: linkedFields.summary || 'Linked issue',
            linkedIssueStatus: linkedStatusName,
            relationship
          };

          if (isBlockedBy) {
            if (statusKnown && !linkedIssueCompleted) {
              blockedIssueKeys.add(issue.key);

              addRisk(
                'Dependency blocked',
                'high',
                `${issue.key} is blocked by ${linkedIssue.key}, which is still unfinished.`,
                riskDetails
              );
            } else if (!statusKnown) {
              addRisk(
                'Dependency to verify',
                'medium',
                `${issue.key} is linked to ${linkedIssue.key}, but its completion status could not be confirmed.`,
                riskDetails
              );
            }
          }

          if (isBlocking) {
            if (statusKnown && !linkedIssueCompleted) {
              blockingIssueKeys.add(issue.key);
              affectedIssueKeys.add(linkedIssue.key);

              addRisk(
                'Blocking another issue',
                'high',
                `${issue.key} is blocking ${linkedIssue.key}, which is still unfinished.`,
                riskDetails
              );
            } else if (!statusKnown) {
              addRisk(
                'Dependency to verify',
                'medium',
                `${issue.key} has a blocking relationship with ${linkedIssue.key}, but its completion status could not be confirmed.`,
                riskDetails
              );
            }
          }
        }

        // Identify blockers affecting at least two unfinished issues.
        if (affectedIssueKeys.size >= 2) {
          highImpactBlockerKeys.add(issue.key);

          addRisk(
            'High-impact blocker',
            'high',
            `${issue.key} is blocking ${affectedIssueKeys.size} unfinished issues: ${[...affectedIssueKeys].join(', ')}.`,
            {
              affectedIssueKeys: [...affectedIssueKeys],
              affectedIssueCount: affectedIssueKeys.size
            }
          );
        }
      }
    }
    overview.blockedIssues = blockedIssueKeys.size;
    overview.blockingIssues = blockingIssueKeys.size;
    overview.highImpactBlockers = highImpactBlockerKeys.size;


    // Calculate a rule-based release readiness score.
    // Each metric counts distinct issues, not individual risk findings.
    const readinessRules = [
      {
        key: 'overdueIssues',
        label: 'Overdue issues',
        weight: 12,
        cap: 24,
        action: 'Review overdue work and agree on revised delivery dates.'
      },
      {
        key: 'highPriorityOpenIssues',
        label: 'Unfinished high-priority issues',
        weight: 6,
        cap: 18,
        action: 'Prioritise and resolve outstanding high-priority work.'
      },
      {
        key: 'blockedIssues',
        label: 'Blocked issues',
        weight: 8,
        cap: 24,
        action: 'Resolve dependencies preventing other issues from progressing.'
      },
      {
        key: 'unassignedOpenIssues',
        label: 'Unassigned issues',
        weight: 3,
        cap: 9,
        action: 'Assign owners to open issues.'
      },
      {
        key: 'highImpactBlockers',
        label: 'High-impact blockers',
        weight: 8,
        cap: 16,
        action: 'Address blockers affecting multiple unfinished issues.'
      }
    ];

    const readinessFactors = readinessRules
      .filter((rule) => overview[rule.key] > 0)
      .map((rule) => ({
        label: rule.label,
        count: overview[rule.key],
        action: rule.action,
        scoreImpact: Math.min(
          overview[rule.key] * rule.weight,
          rule.cap
        )
      }));

    const totalPenalty = readinessFactors.reduce(
      (total, factor) => total + factor.scoreImpact,
      0
    );

    const hasIssues = overview.totalIssues > 0;

const readinessScore = hasIssues
  ? Math.max(0, 100 - totalPenalty)
  : null;


    // Apply stricter release readiness decision rules.
    const hasCriticalReleaseRisk =
      overview.highImpactBlockers > 0 ||
      overview.overdueIssues > 0;

    const hasOutstandingDeliveryRisk =
      overview.blockedIssues > 0 ||
      overview.highPriorityOpenIssues > 0 ||
      overview.unassignedOpenIssues > 0;

    const readinessStatus = !hasIssues
  ? 'Insufficient Data'
  : hasCriticalReleaseRisk
    ? 'Not Ready'
    : hasOutstandingDeliveryRisk
      ? 'At Risk'
      : 'Ready';


    const recommendations = readinessFactors.map(
      (factor) => factor.action
    );

    overview.releaseReadiness = {
      score: readinessScore,
      status: readinessStatus,
      factors: readinessFactors,
      recommendations,
      analysisComplete: !overview.hasMoreIssues,
      scoringMethod: 'Rule-based assessment of open delivery risks.'
    };

    // Generate prioritised recommendations from all detected risk findings.
    overview.deliveryRecommendations = buildDeliveryRecommendations(
      overview.risks
    );

    // Preserve the full count before limiting dashboard findings.
    overview.totalRiskFindings = overview.risks.length;

    // Return a compact list for the dashboard.
    overview.risks = overview.risks.slice(0, 30);

    return overview;
  } catch (error) {
    console.error('ShipSense delivery overview error:', error);

    throw new Error(
      error.message || 'Unable to retrieve Jira delivery data.'
    );
  }
}


async function getAccessibleProjects() {
  try {
    const jiraClient = api.asUser();
    const projects = [];
    let startAt = 0;
    const maxResults = 100;

    while (true) {
      const response = await jiraClient.requestJira(
        route`/rest/api/3/project/search?startAt=${startAt}&maxResults=${maxResults}&orderBy=name`
      );

      if (!response.ok) {
        throw new Error(
          `Jira project retrieval failed (${response.status}).`
        );
      }

      const page = await response.json();
      const pageProjects = page.values || [];

      projects.push(
        ...pageProjects.map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name
        }))
      );

      if (page.isLast || pageProjects.length === 0) {
        break;
      }

      startAt += pageProjects.length;
    }

    return projects;
  } catch (error) {
    console.error('ShipSense project retrieval error:', error);

    throw new Error(
      error.message || 'Unable to retrieve Jira projects.'
    );
  }
}
async function getProjectIdByKey(projectKey) {
  const normalizedKey = String(projectKey || '').trim().toUpperCase();

  if (!/^[A-Z][A-Z0-9_]*$/.test(normalizedKey)) {
    throw new Error('Invalid Jira project key.');
  }

  const jiraClient = api.asApp();

  const response = await jiraClient.requestJira(
    route`/rest/api/3/project/${normalizedKey}`
  );

  if (!response.ok) {
    throw new Error(
      `Unable to find or access Jira project ${normalizedKey} (${response.status}).`
    );
  }

  const project = await response.json();

  return String(project.id);
}
resolver.define('getAccessibleProjects', async () =>
  getAccessibleProjects()
);
resolver.define('getDeliveryOverview', async ({ payload = {} } = {}) =>
  getDeliveryOverview({
    projectId: payload.projectId ?? DEFAULT_PROJECT_ID
  })
);

export async function getDeliveryOverviewForRovo(payload = {}) {
  console.log(
    '[ShipSense Rovo] Received projectKey:',
    payload.projectKey
  );

  const requestedProjectKey =
    typeof payload.projectKey === 'string'
      ? payload.projectKey.trim()
      : '';

  const projectId = requestedProjectKey
    ? await getProjectIdByKey(requestedProjectKey)
    : DEFAULT_PROJECT_ID;

  console.log(
    '[ShipSense Rovo] Resolved projectId:',
    projectId
  );

  return getDeliveryOverview({
    projectId,
    useAppAuth: true
  });
}

export const handler = resolver.getDefinitions();
