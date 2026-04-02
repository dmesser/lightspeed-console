import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';
import {
  Alert,
  Button,
  CodeBlock,
  CodeBlockCode,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  Spinner,
} from '@patternfly/react-core';
import { CheckIcon, TimesIcon } from '@patternfly/react-icons';

import { getApiUrl } from '../config';
import { getRequestInitWithAuthHeader } from '../hooks/useAuth';

export type ToolApprovalRequest = {
  id: string;
  toolName: string;
  toolArgs: Record<string, unknown>;
  reason?: string;
};

type ToolApprovalDialogProps = {
  approvalRequest: ToolApprovalRequest;
  onClose: () => void;
  onResolved: (approved: boolean) => void;
};

const ToolApprovalDialog: React.FC<ToolApprovalDialogProps> = ({
  approvalRequest,
  onClose,
  onResolved,
}) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submitDecision = React.useCallback(
    async (approved: boolean) => {
      setIsSubmitting(true);
      setError(null);

      try {
        const requestInit = getRequestInitWithAuthHeader();
        const response = await consoleFetch(
          getApiUrl('tool-approvals/decision'),
          {
            ...requestInit,
            method: 'POST',
            headers: {
              ...requestInit.headers,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              approval_id: approvalRequest.id,
              approved,
            }),
          },
        );

        if (response.ok) {
          onResolved(approved);
          onClose();
        } else {
          const body = await response.json();
          setError(body?.detail?.cause || t('Failed to submit approval decision'));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('Network error'));
      } finally {
        setIsSubmitting(false);
      }
    },
    [approvalRequest.id, onClose, onResolved, t],
  );

  const argsDisplay = React.useMemo(() => {
    try {
      return JSON.stringify(approvalRequest.toolArgs, null, 2);
    } catch {
      return String(approvalRequest.toolArgs);
    }
  }, [approvalRequest.toolArgs]);

  return (
    <Modal
      variant={ModalVariant.medium}
      isOpen
      onClose={onClose}
      aria-label={t('Tool approval required')}
    >
      <ModalHeader title={t('Tool Approval Required')} />
      <ModalBody>
        {error && (
          <Alert variant="danger" isInline title={t('Error')}>
            {error}
          </Alert>
        )}

        <Alert variant="warning" isInline isPlain title={t('Action requires your approval')}>
          {approvalRequest.reason ||
            t('The AI agent wants to execute a state-changing action. Review the details below.')}
        </Alert>

        <DescriptionList isHorizontal style={{ marginTop: '1rem' }}>
          <DescriptionListGroup>
            <DescriptionListTerm>{t('Tool')}</DescriptionListTerm>
            <DescriptionListDescription>
              <strong>{approvalRequest.toolName}</strong>
            </DescriptionListDescription>
          </DescriptionListGroup>
        </DescriptionList>

        <div style={{ marginTop: '1rem' }}>
          <strong>{t('Arguments')}</strong>
          <CodeBlock style={{ marginTop: '0.5rem' }}>
            <CodeBlockCode>{argsDisplay}</CodeBlockCode>
          </CodeBlock>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button
          key="approve"
          variant="primary"
          onClick={() => submitDecision(true)}
          isDisabled={isSubmitting}
          icon={isSubmitting ? <Spinner size="sm" /> : <CheckIcon />}
        >
          {t('Approve')}
        </Button>
        <Button
          key="reject"
          variant="danger"
          onClick={() => submitDecision(false)}
          isDisabled={isSubmitting}
          icon={<TimesIcon />}
        >
          {t('Reject')}
        </Button>
        <Button key="cancel" variant="link" onClick={onClose} isDisabled={isSubmitting}>
          {t('Cancel')}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ToolApprovalDialog;
