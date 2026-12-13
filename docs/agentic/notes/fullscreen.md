# Full screen

What the team knows about browser full screen (CH-8, see [[20261213-0008-full-screen-on-mobile]]). From web reports in December 2026, not tested on devices by us.

- iPhone Safari only makes video full screen, not a game page ([WebKit bug 212934](https://bugs.webkit.org/show_bug.cgi?id=212934)).
- iPad Safari does, but reports say rapid taps can raise its "typing in full screen" warning, and it shows its own "swipe down to exit" notice. A page cannot turn either off.
- Admin's decision for CH-8: no full screen on iPad. Nobody in the loop can test a real one, and we do not ship behaviour we cannot verify.
- Going full screen can flip a near-square page (unfolded phone) from wide to tall. The game only treats a flip as a turned phone, and pauses, when it did not come with entering full screen.
