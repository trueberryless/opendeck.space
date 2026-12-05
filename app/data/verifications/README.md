# Translation checks

Which translations a native or fluent speaker has checked. The app and the [translations page](https://opendeck.space/translations), which credits everyone who checked something, read them from here. A file counts as checked while every string in it is covered by a check, and a starter pack counts as verified once every language it is available in is checked.

There is one file per section and language, so checks of different languages or sections never touch the same file:

- `ui/<code>.json`: the interface, `i18n/<code>.json`
- `packs/<pack>/<code>.json`: a starter pack, `app/data/starter-packs/<pack>/<code>.json`

Each file is a list, one entry per person who checked it:

```json
[
  {
    "github": "octocat",
    "did": "did:plc:abc123",
    "name": "Mona",
    "fluency": "native",
    "date": "2026-09-24",
    "commit": "0bcb481969f0739050b6437de538a3526bbe3351",
    "issue": 42,
    "strings": {
      "study.title": "1wigknn",
      "study.again": "17s8xhd"
    }
  }
]
```

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:6b5ebe98a922b104c956b5cd98eb8b7619203bd1678d63638ca3cef094a47f3b -->

`did` is the reviewer's ATproto DID, resolved from the handle in the review issue, and gives their OpenDeck profile the translator badge (see [credits](../credits/README.md)). With a `did`, or a `did` for the same GitHub user in the credits, their credit links to their Bluesky profile. `name` is the name the reviewer asked to be credited with. With a blank name, the credits show only the GitHub username unless the reviewer opts in to using their public GitHub display name. When that lookup succeeds, the workflow stores `githubName` with `showGithubName: true`. Older entries with just `githubName` do not grant consent. Rerunning approval for the same issue leaves its verification entry unchanged. `did`, `name`, `githubName` and `showGithubName` are optional, `fluency` is `native` or `fluent`, and `commit` is the commit the translation was reviewed at.

<!-- /coderabbit-ai-generated:v1 -->

`strings` has a fingerprint for every string the person approved: a short hash of the English text and the translation (`stringFingerprint` in [`shared/translations.ts`](../../../shared/translations.ts)). A string is covered when any check has a fingerprint matching its current English text and translation. When English changes, a new string is added or a translation is edited, its fingerprint no longer matches, so only that string needs another look. The review page then offers just the new and changed strings, and approving them adds their fingerprints to the reviewer's entry. When the same person checks the file again, their fingerprints are merged into their existing entry.

The app doesn't load these files directly. At build time, the [`translation-status`](../../../modules/translation-status.ts) Nuxt module turns them into a small summary (who checked each file and how many strings are pending), and only the review page loads the full file it needs.

These files are written by the [Translation review](../../../.github/workflows/translation-review.yaml) workflow when a maintainer approves a review issue. See [Checking translations](../../../CONTRIBUTING.md#checking-translations).
