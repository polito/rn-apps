import { useEffect, useState } from 'react';
import { Keyboard, ViewProps } from 'react-native';

import { useReplyToTicket } from '../../../core/queries/ticketHooks';
import { Attachment } from '../../services/types/Attachment';
import { MessagingView } from './MessagingView';

interface Props {
  disabled?: boolean;
  ticketId: number;
  onLayout?: ViewProps['onLayout'];
}

export const TicketMessagingView = ({
  disabled,
  ticketId,
  onLayout,
}: Props) => {
  const [message, setMessage] = useState<string>('');
  const [attachment, setAttachment] = useState<Attachment>();

  const { mutate: reply, isPending, isSuccess } = useReplyToTicket(ticketId);

  const onSend = () => {
    reply({
      ticketId: ticketId,
      attachment: attachment as unknown as Blob,
      message: message.trim().replace(/\n/g, '<br>'),
    });
  };

  useEffect(() => {
    if (isSuccess) {
      setMessage('');
      setAttachment(undefined);
      Keyboard.dismiss();
    }
  }, [isSuccess]);

  return (
    <MessagingView
      message={message}
      onMessageChange={setMessage}
      attachment={attachment}
      onAttachmentChange={setAttachment}
      loading={isPending}
      disabled={disabled}
      onLayout={onLayout}
      onSend={onSend}
      numberOfLines={8}
    />
  );
};
