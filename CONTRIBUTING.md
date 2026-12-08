# Morrow contribution conventions

## Commit author

Local repo identity (do **not** set this globally):

- **Name:** `morrow ur fluffy owl`
- **Email:** use your real address already used in this repo (currently `m.hassanjamshaid224@gmail.com`)

```bash
git config user.name "morrow ur fluffy owl"
git config user.email "m.hassanjamshaid224@gmail.com"
git config core.hooksPath .githooks
```

## Commit messages

Every commit subject must be exactly:

```text
morrow ur fluffy owl
```

Do not add `Co-authored-by` trailers for Cursor, cursoragent, or any Cursor product identity. The `.githooks/prepare-commit-msg` and `.githooks/commit-msg` hooks enforce the message and strip Cursor co-author trailers.

## Contributors

Only human project authors are listed as contributors. Cursor / AI assistants must not appear in commit author, committer, or trailer metadata.
