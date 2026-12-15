# ShipSense AI

**Turn Jira delivery data into actionable insights before risks derail your releases.**

ShipSense AI is an Atlassian Forge app that helps software teams understand delivery progress, identify potential risks, assess release readiness, and decide what needs attention first — directly inside Jira.

It combines a Jira delivery dashboard, issue-level analysis, and a Rovo-powered conversational advisor to make delivery intelligence easier to access and act on.

## Features

### 1. Delivery Intelligence Dashboard

Get a project-wide overview of delivery health, including:

- Total Jira issues
- Completed and open issues
- Overdue issues
- Unfinished high-priority issues
- Unassigned work
- Blocked issues and blocking dependencies
- Identified delivery risks

The dashboard includes a project selector, allowing users to analyse accessible Jira projects.

### 2. Rule-Based Release Readiness

ShipSense AI calculates a release-readiness score using identifiable delivery risk factors.

The assessment considers:

- Overdue issues
- Unfinished high-priority issues
- Blocked issues
- Unassigned work
- High-impact blockers affecting multiple unfinished issues

Each factor contributes a weighted penalty to the readiness score. The application also provides a readiness status and practical recommendations.

Possible statuses include:

- **Ready**
- **At Risk**
- **Not Ready**
- **Insufficient Data**

The score is a rule-based delivery indicator, not a guarantee of release success.

### 3. Jira Issue-Level Insights

The issue panel analyses individual Jira issues and their linked dependencies.

It identifies:
- Overdue work
- Unassigned issues
- High-priority unfinished work
- Unresolved blocking dependencies
- Issues blocking other unfinished work

Each assessment includes reasons and a recommended action.

### 4. Rovo Delivery Advisor

ShipSense AI includes a Rovo agent that allows users to ask questions about delivery health in natural language.

Example questions:

- What is putting this release at risk?
- Which Jira issues should we prioritise first?
- Explain the current release readiness score.
- What delivery blockers need attention?

The agent retrieves current Jira delivery information through a Forge action and can analyse a specified project when a project key is provided.

## How It Works

1. ShipSense AI retrieves Jira project and issue information through the Jira REST API.
2. Its analysis engine evaluates issue statuses, priorities, due dates, assignees, and dependencies.
3. Rule-based logic identifies delivery risks and calculates release readiness.
4. The dashboard and issue panel present the findings.
5. The Rovo agent makes the same delivery intelligence accessible through conversational queries.

**Important:** The current delivery analysis is rule-based. It does not depend on paid external LLM API calls for calculating risk findings or readiness scores.

## Technology Stack

| Area | Technologies |
|---|---|
| Platform | Atlassian Forge |
| Backend | JavaScript, Node.js |
| Frontend | React 18 |
| Frontend tooling | Vite 8 |
| Jira integration | Jira REST API |
| Forge integration | `@forge/api`, `@forge/resolver`, `@forge/bridge` |
| Conversational interface | Atlassian Rovo |
| Runtime | Node.js 24 |

## Architecture

```text
ShipSense AI
│
├── Jira Admin Dashboard
│   └── Project-wide delivery overview
│
├── Jira Issue Panel
│   └── Individual issue and dependency insights
│
├── Rovo Delivery Advisor
│   └── Natural-language delivery queries
│
└── Forge Backend
    ├── Jira REST API integration
    ├── Delivery risk analysis
    ├── Release readiness calculation
    └── Prioritised recommendations
```

The dashboard and Rovo action use shared delivery-analysis logic to keep their results consistent.

## Getting Started

### Prerequisites

- Node.js 24 or compatible supported runtime
- npm
- An Atlassian Cloud development site
- An Atlassian account
- Atlassian Forge CLI

Install the Forge CLI:

```bash
npm install -g @forge/cli
```

Authenticate:

```bash
forge login
```

### Clone the Repository

```bash
git clone https://github.com/sammy-nug/shipsense-ai.git
cd shipsense-ai
```

### Install Dependencies

Install the backend dependencies:

```bash
npm install
```

Install the frontend dependencies:

```bash
cd static/main-custom-ui
npm install
```

### Build the Frontend

From `static/main-custom-ui`, run:

```bash
npm run build
```

This generates the frontend assets used by the Forge application.

### Deploy with Forge

Return to the project root:

```bash
cd ../..
```

For deployment, you need a Forge app registered to your own Atlassian developer environment. The repository's existing app ID belongs to its original development app; create and configure your own app before deploying a separate instance.

Once your app is configured, run:

```bash
forge lint
forge deploy
```

Install the app on your Jira development site:

```bash
forge install
```

Follow the Forge CLI prompts to select your Atlassian site and Jira product.

For subsequent deployments, use the appropriate Forge environment and installation options.

Refer to the [Atlassian Forge documentation](https://developer.atlassian.com/platform/forge/) for detailed setup and deployment instructions.

## Permissions

The current manifest requests the following Jira permission:

- `read:jira-work`

ShipSense AI uses Jira information available under the authorised context to provide delivery insights. Users must have appropriate Jira access to the projects and issues being analysed.

## Current Limitations

- Delivery analysis is based on explicit rules and Jira data, not predictive machine learning.
- The dashboard analysis is bounded to a maximum of 500 issues per request. Where more issues exist, the result indicates that the analysis is incomplete.
- Readiness scores are indicators and should be interpreted alongside project context and team judgement.
- The application currently focuses on Jira delivery information.

## Roadmap

Potential future improvements include:

- Historical delivery trends and comparisons
- More advanced risk insights
- Team-level delivery analytics
- Proactive risk notifications
- Expanded Rovo conversational capabilities

## Project Status

Built for **Atlassian Codegeist 2026**.

The application has been deployed to a Jira development environment, with the dashboard, issue panel, and Rovo delivery analysis manually tested.

## Author

**Samuel Emmanuel**

- GitHub: [@sammy-nug](https://github.com/sammy-nug)
- Project repository: [ShipSense AI](https://github.com/sammy-nug/shipsense-ai)

---

*ShipSense AI — Better visibility. Earlier risk detection. More informed delivery decisions.*
