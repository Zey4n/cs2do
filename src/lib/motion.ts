/**
 * How pop-ups leave the screen. They open with a spring, but a spring takes
 * about half a second to settle on the way out, and the closed pop-up would keep
 * blocking taps until then.
 */
export const POPUP_EXIT = { duration: 0.16, ease: "easeIn" } as const;
