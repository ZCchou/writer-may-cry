# Base letter reconstruction prompts

Built-in `image_gen` editing mode, `transparent_background: true`, 2026-12-01. Each letter was generated separately from the user-supplied screenshot, inspected, and copied into `assets/runtime`. These are AI reconstructions, not original game texture extractions. The S/SS/SSS letters and complete evaluation-word prompts are recorded in [rank-asset-prompts.md](rank-asset-prompts.md).

## D — rank-D-ai.png

Input: user screenshot `codex-clipboard-b3d89627-3656-41cb-9ba6-3c639010ad4c.png`.

Prompt: Use case: precise-object-edit. Production game HUD asset for Writer May Cry. Reconstruct ONLY the large gothic metallic letter D from the reference, preserving its distinctive tall angular silhouette, long sharp down-left spur, dark gunmetal thick beveled rim, silver highlights and inset flat neutral medium-gray interior. Restore clean crisp complete uncut edges. Straight-on orthographic 2D icon, not perspective, centered and occupying 90% of a square canvas. True transparent background, including the hole inside D. Remove green backdrop, cyan glow, all background rings, all watermark/comment text, and the word Dismal. No text other than the single letter D. Entire icon grayscale, NO blue, gold or glow: the gray interior will be filled with energy at runtime. High-quality polished dark fantasy game UI, faithful to reference geometry.

Generated file: `exec-4658bc6d-f5be-4b2b-b6cf-28928e3835f6.png`.

## C — rank-C-ai.png

Inputs: user screenshot `codex-clipboard-1e50fe78-589f-46fb-a442-873910fcf9b1.png`, generated D as material reference.

Prompt: Production transparent game HUD asset. Image 1 is the edit target, image 2 the matching material/style reference. Reconstruct ONLY the large gothic letter C from image 1: preserve its angular tall open-right silhouette, pointed upper-right and bottom-right hooks, thick dark gunmetal bevel and silver highlights. Smooth inset flat neutral medium-gray interior, same gray material as image 2. Complete all edges, crisp high-quality polished game UI, straight-on orthographic. Center glyph occupying 90% of square canvas. Actual transparent background and transparent empty space inside C. Remove all green, cyan glow, rings, watermark/comments and the word Crazy. ONLY C, no additional text. Entire letter grayscale, no colored light or energy, no background shadow.

Generated file: `exec-9f0b1b54-c597-43ad-af1b-fb40935b9b6c.png`.

## B — rank-B-ai.png

Inputs: user screenshot `codex-clipboard-a606566b-f002-4924-9337-a24b1a40bd9f.png`, generated D as material reference.

Prompt: Production game HUD icon, precise reconstruction. Image 1 edit target, image 2 style reference. Reconstruct ONLY large gothic B from image 1, keeping its distinctive angular two counter holes, lightning-like upper-left and long lower-left spurs, dark thick gunmetal bevel and silver highlights. Replace all blue interior with smooth flat neutral medium gray inset, identical material to image 2. Center complete glyph at 90% of square canvas, orthographic front. True transparency outside and in both B holes. Remove green, background glow, rings, watermark, comments and word Badass. Only B, no text. Crisp complete edges, high-quality dark fantasy metallic UI, all grayscale.

Generated file: `exec-b6b546e3-e0d7-49df-a3a1-fa731fffdf36.png`.

## A — rank-A-ai.png

Inputs: user screenshot `codex-clipboard-ec78755b-4860-42aa-93a8-16536f0d7326.png`, generated D as material reference.

Prompt: Production game HUD icon reconstruction. Image 1 edit target, image 2 matching material. ONLY large gothic angular letter A, with elongated down-left spur and sharp down-right foot, narrow triangular counter and dark thick gunmetal bevel. Preserve reference A silhouette. Change blue interior to smooth flat neutral medium gray inset matching image 2. Metallic silver highlights on dark rim, front orthographic, crisp complete edges, centered 90% of square canvas. Real transparency outside and inside cutout. Remove all backdrop, colored glow, rings, watermark/comments and word Apocalyptic. No other text. Grayscale, high-quality dark fantasy UI.

Generated file: `exec-db9658b0-73eb-4274-9738-5ed85252f957.png`.

Default built-in output directory for these four files: `C:/Users/Administrator/.codex/generated_images/01a22f76-a4ac-7ab1-a173-0e994c143948`. The project consumes the copied files in `assets/runtime`, with no dependency on the generation directory.
