import {
  RdsAvatar,
  RdsBox,
  RdsButton,
  RdsChip,
  RdsList,
  RdsProgress,
  RdsStack,
  RdsTag,
  RdsTypography,
} from '@waiin/raaghu-react';
import PeopleIcon from '@mui/icons-material/PeopleAlt';
import MoneyIcon from '@mui/icons-material/AttachMoney';
import WorkIcon from '@mui/icons-material/WorkOutline';
import TicketIcon from '@mui/icons-material/ConfirmationNumber';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorIcon from '@mui/icons-material/ErrorOutline';
import ClockIcon from '@mui/icons-material/ScheduleOutlined';
import FlashIcon from '@mui/icons-material/FlashOn';
import TrendingUp from '@mui/icons-material/TrendingUp';
import TrendingDown from '@mui/icons-material/TrendingDown';
import './DashboardPage.scss';

// Sample data. Replace with API calls when the dashboard is wired to a backend.

const KPI_METRICS = [
  { label: 'Total Users', value: '12,847', trend: '+12%', trendUp: true, caption: 'vs last month', color: 'primary', icon: PeopleIcon, progress: 72 },
  { label: 'Revenue', value: '$48,293', trend: '+8%', trendUp: true, caption: 'vs last month', color: 'success', icon: MoneyIcon, progress: 58 },
  { label: 'Active Projects', value: '156', trend: '+3', trendUp: true, caption: 'new this week', color: 'secondary', icon: WorkIcon, progress: 81 },
  { label: 'Open Tickets', value: '24', trend: '-6', trendUp: false, caption: 'resolved today', color: 'warning', icon: TicketIcon, progress: 35 },
] as const;

const RECENT_ACTIVITY = [
  { id: 'a1', user: 'Alice Martin', initials: 'AM', action: 'Closed ticket #1284 — Login timeout', time: '5m ago', tag: 'Ticket', color: 'primary' },
  { id: 'a2', user: 'Bob Chen', initials: 'BC', action: 'Created new project "Q3 Launch"', time: '23m ago', tag: 'Project', color: 'success' },
  { id: 'a3', user: 'Sarah Kim', initials: 'SK', action: 'Updated user permissions for Marketing team', time: '1h ago', tag: 'Users', color: 'secondary' },
  { id: 'a4', user: 'James Patel', initials: 'JP', action: 'Deployed release v2.4.1 to production', time: '3h ago', tag: 'Deploy', color: 'error' },
  { id: 'a5', user: 'Emily Davis', initials: 'ED', action: 'Resolved ticket #1279 — Dashboard crash on mobile', time: '5h ago', tag: 'Ticket', color: 'info' },
];

const HEALTH_STATS = [
  { label: 'Uptime', value: '99.9%', color: 'success', icon: CheckIcon },
  { label: 'Avg. Response', value: '142ms', color: 'primary', icon: FlashIcon },
  { label: 'Critical Issues', value: '2', color: 'error', icon: ErrorIcon },
  { label: 'Pending Reviews', value: '18', color: 'warning', icon: ClockIcon },
];

const MONTHLY_GOAL = { label: 'Monthly Goal', percent: 78, summary: '$37,668 of $48,300 target' };

/** Overview of users, revenue, projects, tickets and system health. */
export default function DashboardPage() {
  const activityItems = RECENT_ACTIVITY.map((entry) => ({
    id: entry.id,
    primary: entry.user,
    secondary: entry.action,
    avatar: (
      <RdsBox className="dashboard__activity-avatar" data-accent={entry.color}>
        <RdsAvatar size="medium">{entry.initials}</RdsAvatar>
      </RdsBox>
    ),
    secondaryAction: (
      <RdsStack alignItems="flex-end" spacing={0.75} className="dashboard__activity-meta" data-accent={entry.color}>
        <RdsTag label={entry.tag} size="small" className="dashboard__tag" />
        <RdsTypography variant="caption" className="dashboard__time">{entry.time}</RdsTypography>
      </RdsStack>
    ),
  }));

  return (
    <RdsBox className="dashboard">
      {/* Header */}
      <RdsStack
        direction="row"
        alignItems="flex-start"
        justifyContent="space-between"
        flexWrap="wrap"
        spacing={1}
        useFlexGap
        className="dashboard__header"
      >
        <RdsBox>
          <RdsTypography variant="h5" component="h1" className="dashboard__title">Overview</RdsTypography>
          <RdsTypography variant="body2" className="dashboard__subtitle">
            Welcome back, <strong>John</strong>. Here's what's happening today.
          </RdsTypography>
        </RdsBox>
        <RdsChip icon={<CheckIcon />} label="All systems operational" size="small" className="dashboard__status" />
      </RdsStack>

      {/* KPI cards */}
      <RdsBox className="dashboard__kpis">
        {KPI_METRICS.map(({ label, value, trend, trendUp, caption, color, icon: Icon, progress }) => (
          <RdsBox key={label} className="dashboard__card dashboard__kpi" data-accent={color}>
            <RdsStack direction="row" alignItems="center" justifyContent="space-between" className="dashboard__kpi-header">
              <RdsTypography variant="body2" className="dashboard__kpi-label">{label}</RdsTypography>
              <RdsBox className="dashboard__icon-tile">
                <Icon fontSize="small" />
              </RdsBox>
            </RdsStack>
            <RdsTypography variant="h4" className="dashboard__kpi-value">{value}</RdsTypography>
            <RdsStack
              direction="row"
              alignItems="center"
              spacing={0.5}
              className={trendUp ? 'dashboard__kpi-trend' : 'dashboard__kpi-trend dashboard__kpi-trend--down'}
            >
              {trendUp ? <TrendingUp fontSize="inherit" /> : <TrendingDown fontSize="inherit" />}
              <RdsTypography variant="caption" className="dashboard__kpi-trend-value">{trend}</RdsTypography>
              <RdsTypography variant="caption" className="dashboard__muted">{caption}</RdsTypography>
            </RdsStack>
            <RdsProgress
              shape="line"
              mode="determinate"
              value={progress}
              color={color}
              className="dashboard__progress"
              aria-label={`${label}: ${progress}% of target`}
            />
          </RdsBox>
        ))}
      </RdsBox>

      <RdsBox className="dashboard__panels">
        {/* Recent activity */}
        <RdsBox component="section" className="dashboard__card" aria-labelledby="recent-activity-title">
          <RdsStack direction="row" alignItems="center" justifyContent="space-between" className="dashboard__card-header">
            <RdsBox>
              <RdsTypography id="recent-activity-title" variant="subtitle1" component="h2" className="dashboard__card-title">
                Recent Activity
              </RdsTypography>
              <RdsTypography variant="caption" className="dashboard__muted">Last 24 hours</RdsTypography>
            </RdsBox>
            <RdsButton variant="transparent" size="small" textCase="unset" className="dashboard__view-all">
              View all
            </RdsButton>
          </RdsStack>
          <RdsList variant="avatar" disablePadding dividers items={activityItems} className="dashboard__activity" />
        </RdsBox>

        <RdsBox className="dashboard__aside">
          {/* System health */}
          <RdsBox component="section" className="dashboard__card" aria-labelledby="system-health-title">
            <RdsBox className="dashboard__card-header">
              <RdsTypography id="system-health-title" variant="subtitle1" component="h2" className="dashboard__card-title">
                System Health
              </RdsTypography>
              <RdsTypography variant="caption" className="dashboard__muted">Real-time metrics</RdsTypography>
            </RdsBox>
            <RdsStack spacing={2} className="dashboard__health">
              {HEALTH_STATS.map(({ label, value, color, icon: Icon }) => (
                <RdsStack key={label} direction="row" alignItems="center" justifyContent="space-between" data-accent={color}>
                  <RdsStack direction="row" alignItems="center" spacing={1}>
                    <RdsBox className="dashboard__icon-tile dashboard__icon-tile--small">
                      <Icon fontSize="small" />
                    </RdsBox>
                    <RdsTypography variant="body2" className="dashboard__health-label">{label}</RdsTypography>
                  </RdsStack>
                  <RdsTypography variant="body2" className="dashboard__health-value">{value}</RdsTypography>
                </RdsStack>
              ))}
            </RdsStack>
          </RdsBox>

          {/* Monthly goal */}
          <RdsBox component="section" className="dashboard__goal">
            <RdsTypography variant="body2" className="dashboard__goal-label">{MONTHLY_GOAL.label}</RdsTypography>
            <RdsTypography variant="h4" className="dashboard__goal-value">{MONTHLY_GOAL.percent}%</RdsTypography>
            <RdsProgress
              shape="line"
              mode="determinate"
              value={MONTHLY_GOAL.percent}
              className="dashboard__progress"
              aria-label={`${MONTHLY_GOAL.label}: ${MONTHLY_GOAL.percent}%`}
            />
            <RdsTypography variant="caption" className="dashboard__goal-summary">{MONTHLY_GOAL.summary}</RdsTypography>
          </RdsBox>
        </RdsBox>
      </RdsBox>
    </RdsBox>
  );
}
