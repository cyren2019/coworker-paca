# Blue brand theme with blue-tinted neutrals

The visual language is currently High-Contrast Minimalism: pure neutral surfaces, one chromatic accent (lime `#9ed957`), and an explicit rule against blue-tinted neutrals or blue-tinted shadows. That rule exists so the single accent lands with full punch; it is not a constraint we care about keeping. We are replacing the accent with blue and letting the neutral surfaces drift cool in dark mode, matching the reference the workbench is modelled on, where a large part of the visual identity comes from the cold background rather than the buttons.

Light mode keeps near-white surfaces so content stays legible; dark mode moves to a deep blue-black ground with cool-grey borders. Shadows become neutral-but-cool rather than warm-neutral.

## Considered Options

- **Accent-only swap**: change `--primary` to blue, leave every neutral untouched. Rejected: it reads as a grey application with blue buttons, not as a blue product.
- **Admin-selectable theme pack**: keep lime as the default and add blue as an option. Rejected: every component would then need verification under N palettes, and the request is to change the scheme, not to add one.

## Consequences

- `docs/guides/design-system.md` must be rewritten where it forbids tinted neutrals and tinted shadows. Left as-is, the document would contradict the implementation.
- The existing admin-controlled accent color keeps working and keeps overriding `--primary` and its related variables. Its default and preset ordering change to put blue first, so a fresh instance reads as blue; an instance that deliberately set another color stays as it was.
- Legacy semantic variables in `index.css` (`--lagoon`, `--palm`, `--kicker`, `--sea-ink*`) and roughly 25 hardcoded green hex literals must be converted, or they will keep showing lime.
