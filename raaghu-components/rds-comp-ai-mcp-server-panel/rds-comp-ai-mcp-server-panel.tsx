import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-mcp-server-panel.scss';

export type RdsAiMcpServerStatus = 'connected' | 'connecting' | 'needs-auth' | 'failed';

export interface RdsAiMcpServer {
  id: string;
  name: string;
  status: RdsAiMcpServerStatus;
  transport?: string;
  tools?: string[];
  error?: string;
}

export interface RdsCompAiMcpServerPanelLabels {
  title: string;
  summary: (connected: number, total: number) => string;
  tools: (count: number) => string;
  status: Record<RdsAiMcpServerStatus, string>;
  authorize: string;
  authorizeServer: (name: string) => string;
  toolList: (name: string) => string;
  empty: string;
}

export interface RdsCompAiMcpServerPanelProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content'> {
  servers: RdsAiMcpServer[];
  defaultOpen?: string[];
  onAuthorize?: (id: string) => void;
  labels?: Partial<RdsCompAiMcpServerPanelLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMcpServerPanelLabels = {
  title: 'Servers',
  summary: (connected, total) => `${connected} of ${total} connected`,
  tools: (count) => `${count} ${count === 1 ? 'tool' : 'tools'}`,
  status: {
    connected: 'Connected',
    connecting: 'Connecting',
    'needs-auth': 'Needs sign-in',
    failed: 'Failed',
  },
  authorize: 'Authorize',
  authorizeServer: (name) => `Authorize ${name}`,
  toolList: (name) => `Tools from ${name}`,
  empty: 'No servers',
};

const RdsCompAiMcpServerPanel = ({
  servers,
  defaultOpen = [],
  onAuthorize,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiMcpServerPanelProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [openIds, setOpenIds] = useState(defaultOpen);
  const rows = useRef(new Map<string, HTMLButtonElement | null>());
  const authorized = useRef('');
  const id = useId();
  const connected = servers.filter((server) => server.status === 'connected').length;

  useEffect(() => {
    const server = servers.find((item) => item.id === authorized.current);
    if (!server || server.status === 'needs-auth') return;
    authorized.current = '';
    if (document.activeElement === document.body) rows.current.get(server.id)?.focus();
  }, [servers]);

  const toggle = (serverId: string) =>
    setOpenIds((current) =>
      current.includes(serverId) ? current.filter((item) => item !== serverId) : [...current, serverId],
    );

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-mcp-server-panel', className)}
      role="group"
      aria-labelledby={`${id}-title`}
    >
      <RdsBox className="rds-comp-ai-mcp-server-panel__header">
        <RdsTypography component="div" id={`${id}-title`} className="rds-comp-ai-mcp-server-panel__title">
          {labels.title}
        </RdsTypography>
        <RdsBox component="span" className="rds-comp-ai-mcp-server-panel__muted" role="status">
          {labels.summary(connected, servers.length)}
        </RdsBox>
      </RdsBox>
      {!servers.length && (
        <RdsBox className="rds-comp-ai-mcp-server-panel__muted">
          {labels.empty}
        </RdsBox>
      )}
      {!!servers.length && (
        <RdsBox component="ul" className="rds-comp-ai-mcp-server-panel__list" role="list">
          {servers.map((server, index) => {
            const open = openIds.includes(server.id);
            const detailId = `${id}-${index}`;
            const ToggleIcon = open ? ExpandMoreIcon : ChevronRightIcon;
            return (
              <RdsBox component="li" key={server.id}>
                <RdsBox className="rds-comp-ai-mcp-server-panel__row">
                  <RdsButton
                    ref={(node: HTMLButtonElement | null) => {
                      rows.current.set(server.id, node);
                    }}
                    className="rds-comp-ai-mcp-server-panel__toggle"
                    variant="transparent"
                    textCase="unset"
                    disableFocusRipple
                    aria-expanded={open}
                    aria-controls={detailId}
                    onClick={() => toggle(server.id)}
                  >
                    <ToggleIcon fontSize="small" aria-hidden="true" />
                    <RdsBox component="span" className="rds-comp-ai-mcp-server-panel__name">{server.name}</RdsBox>
                    <RdsBox component="span" className="rds-comp-ai-mcp-server-panel__meta">
                      {!!server.tools?.length && (
                        <RdsBox component="span" className="rds-comp-ai-mcp-server-panel__muted">{labels.tools(server.tools.length)}</RdsBox>
                      )}
                      <RdsBox component="span" className="rds-comp-ai-mcp-server-panel__muted">{labels.status[server.status]}</RdsBox>
                      <RdsBox component="span"
                        className={`rds-comp-ai-mcp-server-panel__dot rds-comp-ai-mcp-server-panel__dot--${server.status}`}
                        aria-hidden="true"
                      />
                    </RdsBox>
                  </RdsButton>
                  {server.status === 'needs-auth' && onAuthorize && (
                    <RdsButton
                      variant="outlined"
                      size="small"
                      textCase="unset"
                      aria-label={labels.authorizeServer(server.name)}
                      onClick={() => {
                        authorized.current = server.id;
                        onAuthorize(server.id);
                      }}
                    >
                      {labels.authorize}
                    </RdsButton>
                  )}
                </RdsBox>
                <RdsBox id={detailId} className="rds-comp-ai-mcp-server-panel__detail" hidden={!open}>
                  <RdsBox className="rds-comp-ai-mcp-server-panel__muted">
                    {[server.transport, labels.status[server.status]].filter(Boolean).join(' · ')}
                  </RdsBox>
                  {server.error && (
                    <RdsBox className="rds-comp-ai-mcp-server-panel__error">
                      {server.error}
                    </RdsBox>
                  )}
                  {!!server.tools?.length && (
                    <RdsBox component="ul"
                      className="rds-comp-ai-mcp-server-panel__tools"
                      role="list"
                      aria-label={labels.toolList(server.name)}
                    >
                      {server.tools.map((tool) => (
                        <RdsBox component="li" key={tool}>
                          <RdsChip size="small" className="rds-comp-ai-mcp-server-panel__tool" label={tool} />
                        </RdsBox>
                      ))}
                    </RdsBox>
                  )}
                </RdsBox>
              </RdsBox>
            );
          })}
        </RdsBox>
      )}
    </RdsCard>
  );
};

RdsCompAiMcpServerPanel.displayName = 'RdsCompAiMcpServerPanel';
export default RdsCompAiMcpServerPanel;
