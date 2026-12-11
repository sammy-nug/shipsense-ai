import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

// Retrieve Jira issues visible to the current user and calculate
// delivery indicators from the fields returned by Jira.
resolver.define('getDeliveryOverview', async () => {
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

  try {
    for (let pageNumber = 0; pageNumber < maxPages; pageNumber += 1) {
      const requestBody = {
        jql: 'project = SHIP ORDER BY updated DESC',
        maxResults: pageSize,
        fields: requestedFields
      };

      if (nextPageToken) {
        requestBody.nextPageToken = nextPageToken;
      }

      const response = await api.asUser().requestJira(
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
      analysedAt: new Date().toISOString(),
      sampleLimit: pageSize * maxPages,
      hasMoreIssues: Boolean(nextPageToken),
      risks: []
    };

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

      const addRisk = (type, severity, description) => {
        overview.risks.push({
          issueKey: issue.key,
          summary: fields.summary || 'Untitled issue',
          type,
          severity,
          description,
          status: status.name || 'Unknown',
          priority: fields.priority?.name || 'Unspecified',
          assignee: fields.assignee?.displayName || 'Unassigned'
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

        const hasBlockingLink = links.some((link) => {
          const linkType = (
            link.type?.name || ''
          ).toLowerCase();

          return linkType.includes('blocks');
        });

        const statusIndicatesBlocked =
          statusName.includes('blocked');

        if (hasBlockingLink || statusIndicatesBlocked) {
          overview.blockedIssues += 1;

          addRisk(
            'Blocked',
            'high',
            'Jira indicates a blocking relationship or blocked status.'
          );
        }
      }
    }

    // Return a compact list for the dashboard.
    overview.risks = overview.risks.slice(0, 30);

    return overview;
  } catch (error) {
    console.error('ShipSense delivery overview error:', error);

    throw new Error(
      error.message || 'Unable to retrieve Jira delivery data.'
    );
  }
});

export const handler = resolver.getDefinitions();
