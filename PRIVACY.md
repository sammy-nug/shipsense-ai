# ShipSense AI Privacy Policy

**Last updated: December 15, 2026**

## 1. Introduction

ShipSense AI is an Atlassian Forge application that analyses Jira delivery information and presents delivery risks, release-readiness indicators, and recommended actions.

This Privacy Policy explains how ShipSense AI accesses and processes information when installed and used in an Atlassian Jira environment.

## 2. Information accessed and processed

Depending on the Jira project, issue, and permissions available to the user, ShipSense AI may access and process:

- Jira project names, keys, and identifiers.
- Jira issue keys, summaries, issue types, and statuses.
- Issue priorities, creation and update information, and due dates.
- Assignee information, where available.
- Issue links, dependencies, and related issue information.
- Other Jira issue fields required for the application's delivery analysis.

This information is obtained through Atlassian Forge and Jira APIs using the permissions granted to the application.

## 3. How information is used

ShipSense AI uses the information it accesses to:

- Calculate delivery metrics.
- Identify potential delivery risks and blockers.
- Assess issue-level and project-level delivery readiness.
- Analyse issue dependencies.
- Generate prioritised delivery recommendations.
- Display supporting Jira evidence to authorised users.
- Respond to relevant requests through its Jira and Rovo interfaces.

The application's delivery assessments are generated using rule-based logic.

## 4. Storage and retention

Based on the application's current implementation, ShipSense AI does not intentionally maintain its own database of Jira issue information or independently persist Jira project and user information.

The application processes retrieved information to generate results and displays those results within Jira. Its frontend uses temporary application state.

This does not mean that information is never retained by Atlassian. Atlassian may process or retain information, including operational logs, in accordance with its own platform policies and applicable agreements.

## 5. Sharing and third-party services

The application retrieves Jira information through Atlassian's platform APIs and operates within the Atlassian Forge environment.

The current implementation does not identify a separate third-party analytics provider or external AI service receiving Jira issue information.

The application does not intentionally sell Jira information or share it with advertisers.

Atlassian's own handling of information is governed by Atlassian's applicable privacy policies and terms.

## 6. Permissions and access

ShipSense AI requests the Jira permission scope declared in its application configuration to access Jira work information.

The information available to the application depends on its granted permissions and the user's Jira access.

Users and administrators should review the application's permissions before installation and use.

## 7. Security

ShipSense AI operates within the Atlassian Forge platform and uses Atlassian's supported APIs.

No application can guarantee absolute security. Users and administrators should follow their organisation's security policies and Atlassian's recommended practices.

## 8. Children's privacy

ShipSense AI is a workplace productivity application and is not designed specifically for children.

## 9. Changes to this policy

This policy may be updated when the application's functionality, data handling practices, or applicable requirements change. The latest version will be published in the project's repository.

## 10. Contact

For questions or concerns about this policy, contact the project maintainer through the ShipSense AI GitHub repository:

https://github.com/sammy-nug/shipsense-ai

---

This policy describes the application's current intended data handling practices. It does not replace Atlassian's privacy policies or the privacy obligations of the organisation installing the application.
