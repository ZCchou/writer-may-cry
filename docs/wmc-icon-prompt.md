# WMC application icon generation

Generated with the built-in image_gen tool, transparent_background=true, serial calls. This icon is for desktop/taskbar/installer branding; rank letters are separate.

- Selected workspace asset: `assets/branding/wmc-source.png`
- Selected generated output: `C:\Users\Administrator\.codex\generated_images\01a2306b-1d2a-7d93-82b1-5acf73717820\exec-c85dc6e2-6094-40da-9e8d-95ab541fce1e.png`
- First generated output (retained): `C:\Users\Administrator\.codex\generated_images\01a2306b-1d2a-7d93-82b1-5acf73717820\exec-5b68e10d-fdbb-436f-9c05-74464756bfdb.png`
- References: `assets/runtime/rank-D-ai.png`, `assets/runtime/rank-SSS-ai.png`.

## Initial prompt

> Use case: logo-brand. Production desktop application icon for Writer May Cry, matching the two reference images dark fantasy sharp gothic metal style. Exact letters strictly "WMC" (W M C), three letters only, left-to-right in a compact slightly interlocking horizontal monogram, but each letter must remain clearly identifiable even at small taskbar icon sizes. Thick bold angular blackletter glyphs, pointed blade-like serifs, dark gunmetal thick beveled outer frame, cool silver edge highlights. Inset letter faces filled with luminous white-to-ice-blue energy, clean restrained metallic texture. Prioritize bold readable silhouette and broad strokes over tiny ornament. Straight-on orthographic 2D icon, not a perspective object. Composition designed for square app icon: compact centered broad monogram occupying most of the square with 8% safe margin on all sides, balanced height and width, no cropped tips. True transparent background and counters. No background plaque, no circles or rank rings, no smoke, no outer glow fog, no other words or text, no watermark. Preserve the material language of the provided metallic rank icons while drawing W M C rather than D or S.

## Composition refinement prompt

> Use case: precise-object-edit. This is the selected WMC application icon. Keep the WMC lettering, silhouette, materials, pale blue illuminated faces and all details unchanged. Change ONLY composition scale: uniformly reduce the whole existing WMC emblem to 80% of the canvas width, centered horizontally and vertically on the same square truly transparent canvas. Leave at least 10% completely transparent clear padding at left and right, and generous clear padding above and below. Do not add anything. Do not redraw letters, do not add backdrop/shadow/glow/rings. Exact text remains WMC. Complete sharp points must stay inside safe margin.

The second call only requested safer padding around the selected monogram. No CLI/API fallback or post-generation image editing was used. No ICO/ICNS conversion is included here.

