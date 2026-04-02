import { Map as ImmutableMap } from 'immutable';
import * as React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  CodeBlock,
  CodeBlockAction,
  CodeBlockCode,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Icon,
  Label,
  Title,
} from '@patternfly/react-core';
import { InfoCircleIcon } from '@patternfly/react-icons';

import { openToolClear } from '../redux-actions';
import { State } from '../redux-reducers';
import CopyAction from './CopyAction';
import Modal from './Modal';

const ToolModal: React.FC = () => {
  const { t } = useTranslation('plugin__lightspeed-console-plugin');

  const dispatch = useDispatch();

  const tool: ImmutableMap<string, unknown> = useSelector((s: State) => {
    const openTool = s.plugins?.ols?.get('openTool');
    return s.plugins?.ols?.getIn([
      'chatHistory',
      openTool.get('chatEntryIndex'),
      'tools',
      openTool.get('id'),
    ]);
  });

  const onClose = React.useCallback(() => {
    dispatch(openToolClear());
  }, [dispatch]);

  if (!tool) {
    return null;
  }

  const { args, content, name, serverName, status, structuredContent, uiResourceUri } =
    tool.toJS() as {
      args: Record<string, unknown> | string;
      content: string;
      name: string;
      serverName?: string;
      status: string;
      structuredContent?: Record<string, unknown>;
      uiResourceUri?: string;
    };

  const isExecCommand = name === 'execute_command';
  const command =
    isExecCommand && args && typeof args === 'object' ? String((args as Record<string, unknown>).command ?? '') : '';

  const argsFormatted =
    typeof args === 'string'
      ? args
      : Object.entries(args ?? {})
          .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
          .join(', ');

  const structuredContentFormatted = structuredContent
    ? JSON.stringify(structuredContent, null, 2)
    : undefined;

  const modalTitle = isExecCommand && command ? t('Command output') : t('Tool output');

  return (
    <Modal
      className="ols-plugin__attachment-modal"
      isOpen={true}
      onClose={onClose}
      title={
        <>
          <Icon status={status === 'error' ? 'danger' : 'info'}>
            <InfoCircleIcon />
          </Icon>{' '}
          {modalTitle}
        </>
      }
    >
      {status === 'error' && (
        <Alert
          className="ols-plugin__alert"
          isInline
          title={t('An unexpected error occurred')}
          variant="danger"
        >
          {t('Please retry or contact support if the issue persists.')}
        </Alert>
      )}

      {isExecCommand && command ? (
        <>
          <Title className="ols-plugin__tool-section-title" headingLevel="h4">
            {t('Command')}
          </Title>
          <CodeBlock
            actions={
              <>
                <CodeBlockAction />
                <CodeBlockAction>
                  <CopyAction value={command} />
                </CodeBlockAction>
              </>
            }
            className="ols-plugin__code-block ols-plugin__code-block--attachment"
          >
            <CodeBlockCode className="ols-plugin__code-block-code">{command}</CodeBlockCode>
          </CodeBlock>
        </>
      ) : (
        <p>
          {argsFormatted ? (
            <Trans>
              The following output was generated when running{' '}
              <span className="ols-plugin__code-inline">{{ name }}</span> with arguments{' '}
              <span className="ols-plugin__code-inline">{{ argsFormatted }}</span>.
            </Trans>
          ) : (
            <Trans>
              The following output was generated when running{' '}
              <span className="ols-plugin__code-inline">{{ name }}</span> with no arguments.
            </Trans>
          )}
        </p>
      )}

      <DescriptionList className="ols-plugin__tool-metadata" isCompact isHorizontal>
        <DescriptionListGroup>
          <DescriptionListTerm>{t('Status')}</DescriptionListTerm>
          <DescriptionListDescription>
            <Label color={status === 'error' ? 'red' : status === 'success' ? 'green' : 'yellow'}>
              {status}
            </Label>
          </DescriptionListDescription>
        </DescriptionListGroup>
        {serverName && (
          <DescriptionListGroup>
            <DescriptionListTerm>{t('MCP server')}</DescriptionListTerm>
            <DescriptionListDescription>{serverName}</DescriptionListDescription>
          </DescriptionListGroup>
        )}
        {uiResourceUri && (
          <DescriptionListGroup>
            <DescriptionListTerm>{t('UI resource')}</DescriptionListTerm>
            <DescriptionListDescription>
              <span className="ols-plugin__code-inline">{uiResourceUri}</span>
            </DescriptionListDescription>
          </DescriptionListGroup>
        )}
      </DescriptionList>

      {content ? (
        <>
          <Title className="ols-plugin__tool-section-title" headingLevel="h4">
            {t('Output')}
          </Title>
          <CodeBlock
            actions={
              <>
                <CodeBlockAction />
                <CodeBlockAction>
                  <CopyAction value={content} />
                </CodeBlockAction>
              </>
            }
            className="ols-plugin__code-block ols-plugin__code-block--attachment"
          >
            <CodeBlockCode
              className="ols-plugin__code-block-code"
              style={{ maxHeight: '400px', overflow: 'auto' }}
            >
              {content}
            </CodeBlockCode>
          </CodeBlock>
        </>
      ) : (
        <Alert
          className="ols-plugin__alert"
          isInline
          title={t('No output returned')}
          variant="info"
        />
      )}

      {structuredContentFormatted && (
        <>
          <Title className="ols-plugin__tool-section-title" headingLevel="h4">
            {t('Structured content')}
          </Title>
          <CodeBlock
            actions={
              <>
                <CodeBlockAction />
                <CodeBlockAction>
                  <CopyAction value={structuredContentFormatted} />
                </CodeBlockAction>
              </>
            }
            className="ols-plugin__code-block ols-plugin__code-block--attachment"
          >
            <CodeBlockCode
              className="ols-plugin__code-block-code"
              style={{ maxHeight: '400px', overflow: 'auto' }}
            >
              {structuredContentFormatted}
            </CodeBlockCode>
          </CodeBlock>
        </>
      )}
    </Modal>
  );
};

export default ToolModal;
