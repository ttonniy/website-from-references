# Blind review for maintainers

Run only when comparing revisions. Generate two independent outputs with the same model, brief, assets, reference access and budget. Change only the skill revision. Use a fresh run directory for each comparison. Keep a private record of which revision was on the left.

```sh
node evals/blind.mjs prepare old-plan new-plan round-one
node evals/blind.mjs prepare old-shots new-shots round-two desktop.png mobile.png states.jpg
```

The default file is direction.md. Both inputs must contain the same requested relative paths, in order. Only Markdown, plain text, JPEG, PNG and WebP files are accepted. Use clean review copies. Remove identifying links, paths, metadata, model names and version hints first. The tool rejects common leaks and renames files by position. It cannot detect all clues in writing, image metadata or design. Check the packet before sharing.

Give an independent reviewer only a copy of the judge folder, the common brief, references and a neutral description of the numbered files. Keep the parent directory and key private. Ask the reviewer to record the first impression, then compare task completion, fidelity to the brief and reference, originality, legibility and feasibility. Cite evidence per side. Flag broken constraints first. For plans, leave implementation and interactions unverified. Record A, B or tie and the reasons before revealing.

```sh
node evals/blind.mjs reveal round-one A
```

Use the recorded verdict in place of A. The command returns left, right or tie. Repeat across briefs, report wins, losses, ties and unresolved problems. A randomized packet alone or a self-review does not establish an independent blind result.
