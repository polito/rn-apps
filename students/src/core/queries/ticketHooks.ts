import { useCallback, useMemo } from 'react';

import { pluckData, rethrowApiError } from '@polito/lib/core';
import {
  CreateTicketRequest,
  GetTicketAttachmentRequest,
  GetTicketReplyAttachmentRequest,
  ReplyToTicketRequest,
  Ticket,
  TicketFeedbackRequest,
  TicketOverview,
  TicketStatus,
  TicketsApi,
} from '@polito/student-api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { withNativeDownloader } from '../storage/apiDownload';

export const TICKETS_QUERY_KEY = ['tickets'];
export const TICKET_QUERY_PREFIX = 'ticket';

export const LEGACY_CLOSED_TICKET_STATUS = 'closed' as const;

export const CONCLUDED_TICKET_STATUSES = [
  TicketStatus.Resolved,
  TicketStatus.Autoresolved,
  TicketStatus.Duplicate,
] as const satisfies readonly TicketStatus[];

export const isConcludedTicketStatus = (status?: TicketStatus | string) =>
  (CONCLUDED_TICKET_STATUSES as readonly string[]).includes(status ?? '') ||
  status === LEGACY_CLOSED_TICKET_STATUS;

export const isResolvedTicketStatus = (status?: TicketStatus | string) =>
  status === TicketStatus.Resolved || status === LEGACY_CLOSED_TICKET_STATUS;

export type TicketStatusGroup =
  | 'open'
  | 'resolved'
  | 'duplicate'
  | 'waitingUser';

export const getTicketStatusGroup = (
  status?: TicketStatus | string,
): TicketStatusGroup => {
  if (isResolvedTicketStatus(status) || status === TicketStatus.Autoresolved) {
    return 'resolved';
  }
  if (status === TicketStatus.Duplicate) {
    return 'duplicate';
  }
  if (status === TicketStatus.WaitingUser) {
    return 'waitingUser';
  }
  return 'open';
};

const TICKETS_ATTACHMENTS_PREFIX = 'attachments';
const TOPICS_QUERY_KEY = ['topics'];
const FAQS_QUERY_KEY = ['faqs'];

const useTicketsClient = (): TicketsApi => {
  return new TicketsApi();
};

export const useGetTickets = () => {
  const ticketsClient = useTicketsClient();

  return useQuery({
    queryKey: TICKETS_QUERY_KEY,
    queryFn: () => ticketsClient.getTickets().then(pluckData),
  });
};

export const useCreateTicket = () => {
  const client = useQueryClient();
  const ticketsClient = useTicketsClient();

  return useMutation({
    mutationFn: async (dto: CreateTicketRequest) => {
      try {
        const res = await ticketsClient.createTicket(dto);
        return pluckData(res);
      } catch (err) {
        await rethrowApiError(err as Error);
      }
    },
    onSuccess() {
      return client.invalidateQueries({ queryKey: TICKETS_QUERY_KEY });
    },
  });
};

export const useReplyToTicket = (ticketId: number) => {
  const client = useQueryClient();
  const ticketsClient = useTicketsClient();
  const invalidatesQueries = [
    TICKETS_QUERY_KEY,
    [TICKET_QUERY_PREFIX, ticketId],
  ];

  return useMutation({
    mutationFn: (dto: ReplyToTicketRequest) => {
      return ticketsClient.replyToTicket(dto);
    },
    onSuccess() {
      return invalidatesQueries.forEach(queryKey =>
        client.invalidateQueries({ queryKey }),
      );
    },
  });
};

export const useGiveTicketReplyFeedback = (
  ticketId: number,
  replyId: number,
) => {
  const client = useQueryClient();
  const ticketsClient = useTicketsClient();

  return useMutation({
    mutationFn: (positive: boolean) =>
      ticketsClient.setTicketReplyFeedback({ ticketId, replyId, positive }),
    onSuccess(_data, positive) {
      if (positive) {
        client.invalidateQueries({ queryKey: TICKETS_QUERY_KEY });
      }
      client.invalidateQueries({
        queryKey: [TICKET_QUERY_PREFIX, ticketId],
      });
    },
  });
};

export const useProvideTicketFeedback = (ticketId: number) => {
  const client = useQueryClient();
  const ticketsClient = useTicketsClient();
  const invalidatesQueries = [
    TICKETS_QUERY_KEY,
    [TICKET_QUERY_PREFIX, ticketId],
  ];

  return useMutation({
    mutationFn: (ticketFeedbackRequest: TicketFeedbackRequest) =>
      ticketsClient.provideTicketFeedback({
        ticketId,
        ticketFeedbackRequest,
      }),
    onSuccess() {
      return invalidatesQueries.forEach(queryKey =>
        client.invalidateQueries({ queryKey }),
      );
    },
  });
};

export const useGetTicket = (ticketId: number) => {
  const ticketsClient = useTicketsClient();

  return useQuery({
    queryKey: [TICKET_QUERY_PREFIX, ticketId],
    queryFn: () => ticketsClient.getTicket({ ticketId }).then(pluckData),
    staleTime: 0,
  });
};

export const useMarkTicketAsClosed = (ticketId: number) => {
  const ticketsClient = useTicketsClient();
  const client = useQueryClient();
  const invalidatesQueries = [
    TICKETS_QUERY_KEY,
    [TICKET_QUERY_PREFIX, ticketId],
  ];

  return useMutation({
    mutationFn: () => ticketsClient.markTicketAsClosed({ ticketId }),
    onSuccess() {
      return invalidatesQueries.forEach(queryKey =>
        client.invalidateQueries({ queryKey }),
      );
    },
  });
};

export const useMarkTicketAsRead = (ticketId: number) => {
  const ticketsClient = useTicketsClient();
  const client = useQueryClient();
  const mutationKey = useMemo(() => ['markTicketAsRead', ticketId], [ticketId]);

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: () => ticketsClient.markTicketAsRead({ ticketId }),
    onSuccess() {
      client.setQueryData<Ticket>([TICKET_QUERY_PREFIX, ticketId], prev =>
        prev ? { ...prev, unreadCount: 0 } : prev,
      );
      client.setQueryData<TicketOverview[]>(TICKETS_QUERY_KEY, prev =>
        prev?.map(ticket =>
          ticket.id === ticketId ? { ...ticket, unreadCount: 0 } : ticket,
        ),
      );
    },
  });

  return useCallback(() => {
    const ticket = client.getQueryData<Ticket>([TICKET_QUERY_PREFIX, ticketId]);
    // The unread count changes on success. Until then, share the pending
    // mutation check across hook instances for this ticket.
    if (
      ticket?.unreadCount &&
      client.isMutating({ mutationKey, exact: true }) === 0
    ) {
      mutate();
    }
  }, [client, mutationKey, mutate, ticketId]);
};

export const useGetTicketTopics = () => {
  const ticketsClient = useTicketsClient();

  return useQuery({
    queryKey: TOPICS_QUERY_KEY,
    queryFn: () => ticketsClient.getTicketTopics().then(pluckData),
  });
};

export const useGetTicketReplyAttachment = (
  { ticketId, replyId, attachmentId }: GetTicketReplyAttachmentRequest,
  fileName: string,
  enabled: boolean,
) => {
  return useQuery({
    queryKey: [TICKETS_ATTACHMENTS_PREFIX, ticketId, replyId, attachmentId],
    queryFn: () =>
      withNativeDownloader(
        TicketsApi,
        c => c.getTicketReplyAttachment({ ticketId, replyId, attachmentId }),
        fileName,
      ),
    enabled,
  });
};

export const useGetTicketAttachment = (
  { ticketId, attachmentId }: GetTicketAttachmentRequest,
  fileName: string,
  enabled: boolean,
) => {
  return useQuery({
    queryKey: [TICKETS_ATTACHMENTS_PREFIX, ticketId, attachmentId],
    queryFn: () =>
      withNativeDownloader(
        TicketsApi,
        c => c.getTicketAttachment({ ticketId, attachmentId }),
        fileName,
      ),
    enabled,
  });
};

export const useSearchTicketFaqs = (search: string) => {
  const ticketsClient = useTicketsClient();

  return useQuery({
    queryKey: FAQS_QUERY_KEY,
    queryFn: () => ticketsClient.searchTicketFAQs({ search }).then(pluckData),
    enabled: false,
    staleTime: 0,
  });
};
