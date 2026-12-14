import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

function isCompleted(fields = {}) {
  return (
    fields.status?.statusCategory?.key === 'done' ||
    Boolean(fields.resolution)
  );
}

function getRecommendation(issue, assessment) {
  if (issue.isCompleted) {
    return 'This issue is complete. Review any remaining linked work as needed.';
  }

  if (assessment.blockedDependencies.length > 0) {
    return 'Address the blocking dependency before proceeding with this issue.';
  }

  if (assessment.overdue) {
    return 'Review the overdue due date and agree on a revised delivery plan.';
  }

  if (assessment.unassigned) {
    return 'Assign an owner so someone is accountable for progressing this issue.';
  }

  if (assessment.highPriority) {
    return 'Confirm this issue is prioritised appropriately and has a clear delivery plan.';
  }

  if (assessment.unknownDependencies.length > 0) {
    return 'Verify the status of linked dependencies before relying on this assessment.';
  }

  if (assessment.blockingIssues.length > 0) {
    return 'Monitor the issues depending on this work and communicate any delays early.';
  }

  return 'No immediate issue-level risks were detected. Continue monitoring its progress.';
}

resolver.define('getIssueInsights', async (req) => {
  const issueKey = req.context?.extension?.issue?.key;

  if (!issueKey) {
    throw new Error('Unable to identify the current Jira issue. Please reopen the issue panel.');
  }

  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=summary,status,priority,assignee,duedate,issuetype,issuelinks,resolution`
    );

  if (!response.ok) {
    let message = 'Unable to retrieve this Jira issue.';

    try {
      const errorData = await response.json();
      message =
        errorData.errorMessages?.join('; ') ||
        errorData.message ||
        message;
    } catch {
      // Keep the fallback message if Jira does not return JSON.
    }

    throw new Error(`Jira API error (${response.status}): ${message}`);
  }

  const data = await response.json();
  const fields = data.fields || {};

  const issue = {
    key: data.key,
    summary: fields.summary || 'No summary available',
    issueType: fields.issuetype?.name || 'Unknown',
    status: fields.status?.name || 'Unknown',
    statusCategory: fields.status?.statusCategory?.key || 'unknown',
    priority: fields.priority?.name || 'Unspecified',
    assignee: fields.assignee?.displayName || 'Unassigned',
    dueDate: fields.duedate || null,
    isCompleted: isCompleted(fields)
  };

  const dependencies = (fields.issuelinks || []).map((link) => {
    const linkedIssue = link.outwardIssue || link.inwardIssue;
    const relationship = link.outwardIssue
      ? link.type?.outward
      : link.type?.inward;

    const linkedFields = linkedIssue?.fields || {};
    const relation = relationship || link.type?.name || 'relates to';
    const relationText = relation.toLowerCase();

    const isBlockedBy =
      relationText.includes('is blocked by') ||
      relationText.includes('blocked by');

    const isBlocking =
      relationText.includes('blocks') && !isBlockedBy;

    const statusKnown = Boolean(
      linkedFields.status?.name || linkedFields.resolution
    );

    return {
      key: linkedIssue?.key || 'Unknown issue',
      summary: linkedFields.summary || 'Summary unavailable',
      relationship: relation,
      status: linkedFields.status?.name || 'Status unavailable',
      priority: linkedFields.priority?.name || 'Unspecified',
      isCompleted: isCompleted(linkedFields),
      statusKnown,
      isBlockedBy,
      isBlocking
    };
  }).filter((dependency) => dependency.key !== 'Unknown issue');

  const today = new Date().toISOString().slice(0, 10);

  const overdue =
    !issue.isCompleted &&
    Boolean(issue.dueDate) &&
    issue.dueDate < today;

  const unassigned =
    !issue.isCompleted &&
    issue.assignee === 'Unassigned';

  const highPriority =
    !issue.isCompleted &&
    ['high', 'highest'].includes(issue.priority.toLowerCase());

  const blockedDependencies = dependencies.filter(
    (dependency) =>
      dependency.isBlockedBy &&
      dependency.statusKnown &&
      !dependency.isCompleted
  );

  const unknownDependencies = dependencies.filter(
    (dependency) =>
      dependency.isBlockedBy &&
      !dependency.statusKnown
  );

  const blockingIssues = dependencies.filter(
    (dependency) =>
      dependency.isBlocking &&
      dependency.statusKnown &&
      !dependency.isCompleted
  );

  const assessment = {
    overdue,
    unassigned,
    highPriority,
    blockedDependencies,
    unknownDependencies,
    blockingIssues
  };

  const reasons = [];

  if (blockedDependencies.length > 0) {
    reasons.push('This issue is blocked by unfinished linked work.');
  }

  if (overdue) {
    reasons.push('The issue has passed its due date.');
  }

  if (unassigned) {
    reasons.push('The issue has no assigned owner.');
  }

  if (highPriority) {
    reasons.push('The issue has High or Highest Jira priority.');
  }

  if (unknownDependencies.length > 0) {
    reasons.push('The status of one or more blocking dependencies could not be verified.');
  }

  if (blockingIssues.length > 0) {
    reasons.push('This issue is blocking other unfinished work.');
  }

  let status;

  if (issue.isCompleted) {
    status = 'Completed';
  } else if (blockedDependencies.length > 0) {
    status = 'Blocked';
  } else if (reasons.length > 0) {
    status = 'At Risk';
  } else {
    status = 'No immediate risks';
  }

  return {
    issue,
    assessment: {
      status,
      reasons,
      overdue,
      unassigned,
      highPriority,
      blockedDependencies,
      unknownDependencies,
      blockingIssues,
      recommendedAction: getRecommendation(issue, assessment)
    },
    dependencies,
    analysedAt: new Date().toISOString()
  };
});

export const handler = resolver.getDefinitions();
