# Homepage rebuild · wow-factor acceptance record

Run on 10 December 2026 from a cloud container with a software (SwiftShader) rasteriser. There is no GPU, no human eye on motion, and no real phone, so the frame-rate item and the "does it feel like a wow" judgement stay open for a person on real hardware.

| Beat | How it was checked here | Result |
| --- | --- | --- |
| R-ball drop into the wordmark (preloader) | e2e: preloader shows once, is skipped for reduced motion, never blocks past 3.5 s | Verified by test; the visual drop was not watched |
| Hero depth parallax and rose grade | Screenshot at 1440x900 and Pixel 7 emulation | The green silk reads plum-rose; depth parallax unverified by eye |
| Petals | `data-gl-particles` count and screenshots | Rose petals visible; flour visible in Dough |
| Chapters scrub, liquid transition | Pin tests plus mid-range screenshots for all three | Pins hold and release; Fire shows the pastry plane, Finish swings in on a curved mask |
| Pinned collection rail | e2e asserts the rail slides; screenshots in EN and AR | Works in both directions |
| Finale foil sweep and petal burst | e2e asserts `data-arrived`, wordmark and CTA visible; screenshot | Visible; the foil sweep itself was not seen mid-animation |
| About 60 fps on a mid-range laptop | Not measurable here | **Open: needs a real device** |
| Phone pass | Pixel 7 emulation, `lite` tier | Layout correct; found and fixed an arch-mask bug on narrow screens |
| `/ar/` pass | e2e RTL parity plus screenshots | Mirrored correctly |

Follow-ups before sign-off: a human review on a real GPU for frame rate and feel, a native Arabic review, and replacing the flagged demo content (see `docs/content-brief.md`).
