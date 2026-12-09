# Local game save retention

The shelf removes a game's local progress, undo state, rolling recovery, migration copies, archived conflict copies and local Google-transfer backups after 120 hours without play. It keeps completed history, custom decks, account connection settings and remote Google saves. All original game bundles and native game URLs stay unchanged.

- Opening a game, committing progress or leaving its screen records activity. Existing saves without activity metadata receive five days of grace from the first load of this version.
- Cleanup runs after storage hydration, before opening another game, on returning to the site and hourly while it is open. A closed browser performs cleanup on the next visit.
- An open game has a renewable three-minute lease, refreshed every minute, so cleanup in another window preserves it. Save revisions remain independent of activity metadata.
- Cleanup uses one IndexedDB transaction. Failures keep existing saves and backups. A choice arriving while cleanup commits is retained and saved as fresh progress. Expiration tombstones prevent stale windows from reintroducing the deleted save.
- Removing local progress resets its local cloud overwrite baseline to zero. It does not send a cloud deletion or save request.
- Device storage management shows the last-played time and expected cleanup time in Korean time. File exports remain available before expiry.

Validation:

Run: node --test tests/game-retention-r1.test.cjs

18 storage tests cover migration, quota, old-window conflicts, cloud overwrite protection, exact five-day boundary, activity renewal, active windows, atomic cleanup failures, full-copy reclamation, restart, backward clock changes and a concurrent choice.

Isolated Chrome checks at 375 x 812 and 1440 x 900 reproduce a full localStorage, migrate 36 game saves (23,023,528 bytes), resume real North American Railways and Barrage saves, verify native bridges, restore progress, display retention dates, protect another active store and expire old games without changing recent games or completed history. Existing cloud and completed-history regression checks also pass.
