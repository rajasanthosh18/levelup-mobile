import { InboxStyleTaskPage } from '@/components/inbox-style-task-page';
import { useLists } from '@/hooks/use-lists';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

const INBOX_TITLE = 'Inbox';
const INBOX_COLOR = '#a78bfa';

export default function ListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { lists } = useLists(userId);

  const isInbox = id === 'inbox';
  const list = useMemo(
    () => (isInbox ? null : lists.find((l) => l.id === id)),
    [id, isInbox, lists]
  );

  const title = isInbox ? INBOX_TITLE : (list?.name ?? 'List');
  const fabColor = isInbox ? INBOX_COLOR : (list?.color ?? INBOX_COLOR);
  const listId = isInbox ? null : id;

  return (
    <InboxStyleTaskPage
      title={title}
      fabColor={fabColor}
      listId={listId}
    />
  );
}
