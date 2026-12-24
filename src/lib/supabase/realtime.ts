import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const BOARD_SYNC_CHANNEL = "cs2do-board-sync";
const BOARD_SYNC_EVENT = "board_changed";

export interface BoardSyncSubscription {
  broadcastChange: () => void;
  unsubscribe: () => void;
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

  const supabase = createSupabaseBrowserClient();
  const channel = supabase.channel(BOARD_SYNC_CHANNEL, {
    config: { broadcast: { self: false, ack: false } },
  });

  channel
    .on("broadcast", { event: BOARD_SYNC_EVENT }, () => {
      onRemoteChange();
    })
    .subscribe();

  return {
    broadcastChange: () => {
      try {
        void channel.send({
          type: "broadcast",
          event: BOARD_SYNC_EVENT,
          payload: { at: Date.now() },
        });
      } catch {
        // Ignore transient Realtime errors; fallback sync will reconcile.
      }
    },
    unsubscribe: () => {
      try {
        void supabase.removeChannel(channel);
      } catch {
        // Ignore cleanup errors during teardown.
      }
    },
  };
}

export function broadcastBoardChange(): void {
  if (!isSupabaseConfigured()) return;

  try {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(BOARD_SYNC_CHANNEL, {
      config: { broadcast: { self: false, ack: false } },
    });

    void channel
      .send({
        type: "broadcast",
        event: BOARD_SYNC_EVENT,
        payload: { at: Date.now() },
      })
      .finally(() => {
        try {
          void supabase.removeChannel(channel);
        } catch {
          // Ignore cleanup errors.
        }
      });
  } catch {
    // Ignore transient broadcast errors; clients also reconcile on focus/heartbeat.
  }
}
