# Checksum notes

Checked 16 December 2026 at commit `3c455bc`, as part of an internal check of every checksum list in the public CAIN-42 repositories.

Some checksum lists here name files that are not in this repository, or whose contents differ from the listed checksum. The lists and the files have been left exactly as they were. This note only records the differences.

| | Entries |
|---|---:|
| Entries in all checksum lists | 266 |
| Present here, but different from the listed checksum | 0 |
| Not in this repository; identical copy in another public CAIN-42 repository | 167 |
| Not in any public CAIN-42 repository | 9 |

## Listed files that are not here

Entries with no public copy: 9. Found in the project's private archive: 9. Not found there either: 0. Outside readers cannot check the private archive.

Some lists name withheld source code on purpose, so that its checksum is on record. Others name files that were never uploaded. The lists do not always say which, so this note does not guess.

| List | Copy in another public repository | No public copy |
|---|---:|---:|
| `proof/bundle/e385-anchor-lag-window-2026-11-26/E385_MANIFEST.json` | 13 | 0 |
| `proof/bundle/e386f-cross-domain-conflict-2026-11-26/E386F_MANIFEST.json` | 12 | 0 |
| `proof/bundle/e387-anchor-quorum-2026-11-26/E387_MANIFEST.json` | 13 | 0 |
| `proof/bundle/e387f-fallible-conflict-auditor-2026-11-26/E387F_MANIFEST.json` | 12 | 0 |
| `proof/bundle/e388-quorum-frontier-2026-11-26/E388_MANIFEST.json` | 13 | 0 |
| `proof/bundle/e393m-quorum-ordered-memory-2026-11-26/E393M_MANIFEST.json` | 19 | 0 |
| `proof/bundle/e393s-shared-memory-doctrine-2026-11-26/E393S_MANIFEST.json` | 14 | 0 |
| `proof/bundle/e394m-compaction-2026-11-26/E394-M_MANIFEST.json` | 15 | 0 |
| `proof/bundle/e395m-selective-disclosure-2026-11-26/E395-M_MANIFEST.json` | 14 | 0 |
| `proof/bundle/e396r-replicated-apply-2026-11-26/E396R_MANIFEST.json` | 14 | 0 |
| `proof/bundle/e397m-client-enforced-scope-2026-11-26/E397-M_MANIFEST.json` | 14 | 0 |
| `proof/bundle/e397r-per-replica-proofs-2026-11-26/E397R_MANIFEST.json` | 14 | 0 |
| `static/open-source/SHA256SUMS` | 0 | 9 |

Every entry, with its full checksum and the location of any public copy, is in [`CHECKSUM_GAPS.csv`](CHECKSUM_GAPS.csv).

## Limits of this check

It compares checksums only. It does not test whether any result is correct, and archives such as `.zip` files were not opened. The private archive was searched by file name, so a renamed copy could have been missed. It was run by the project itself and is not an external review.
