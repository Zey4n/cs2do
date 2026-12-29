import { isSupabaseConfigured } from "@/lib/supabase/config";

const BOARD_SYNC_CHANNEL = "cs2do-board-sync";
const BOARD_SYNC_EVENT = "board_changed";

export interface BoardSyncSubscription {
  broadcastChange: () => void;
  unsubscribe: () => void;
}

// The Supabase client is large, so it is downloaded separately and never
// delays the first tap on the board.
async function openBoardChannel(isCancelled: () => boolean = () => false) {
  const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
  // Channels are shared by name, so an unused one must never be created: closing
  // it later could also close the connection that replaced it.
  if (isCancelled()) throw new Error("Board sync was closed.");
  const supabase = createSupabaseBrowserClient();
  const channel = supabase.channel(BOARD_SYNC_CHANNEL, {
    config: { broadcast: { self: false, ack: false } },
  });
  return {
    channel,
    announce: () =>
      channel.send({
        type: "broadcast",
        event: BOARD_SYNC_EVENT,
        payload: { at: Date.now() },
      }),
    close: () => supabase.removeChannel(channel),
  };
}

export function subscribeToBoardSync(
  onRemoteChange: () => void
): BoardSyncSubscription {
  if (!isSupabaseConfigured()) {
    return {
      broadcastChange: () => {},
      unsubscribe: () => {},
    };
  }

  let closed = false;
  const connection = openBoardChannel(() => closed).then((board) => {
    board.channel
      .on("broadcast", { event: BOARD_SYNC_EVENT }, () => {
        if (!closed) onRemoteChange();
      })
      .subscribe();
    return board;
  });
  // Without a live connection the board still syncs on focus and every 30s.
  connection.catch(() => {});

  return {
    broadcastChange: () => {
      connection.then((board) => board.announce()).catch(() => {});
    },
    unsubscribe: () => {
      closed = true;
      connection.then((board) => board.close()).catch(() => {});
    },
  };
}

export function broadcastBoardChange(): void {
  if (!isSupabaseConfigured()) return;

  // Failures are fine: other boards also sync on focus and every 30s.
  openBoardChannel()
    .then((board) => board.announce().finally(() => board.close()))
    .catch(() => {});
}
