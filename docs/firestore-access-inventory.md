# Pivvo Firestore Access Inventory

Audit and migration note dated 2026-12-11 for the privacy and safety work. This is an implementation note, not a deployment instruction.

## Project and deployed state

- Firebase project: `pivvo-d8371`.
- Database: `(default)`, Firestore Native, Standard edition, region `europe-west1`.
- The repository `firebase.json` configures Hosting and Functions but does not point to a local Firestore rules file.
- Deployed ruleset: `projects/pivvo-d8371/rulesets/4d6840f5-af8f-4446-a53d-3229fc103d93`.
- Deployed rules allow any authenticated user to read and write any document in every collection. This is a critical authorization flaw: private fields and user-owned records are not isolated by UID or relationship.

## Collections referenced by the client

The app screens reference these top-level collections: `activePersonas`, `blocked`, `boosts`, `chemistryProfiles`, `coinTransactions`, `conversations`, `convoAnswers`, `convoChapters`, `convoGoDeeper`, `convoPrompts`, `dailySparks`, `datingProfiles`, `earnedCoins`, `emergencyContacts`, `featureActivations`, `hashtags`, `likedMoments`, `marketListings`, `matches`, `messages`, `moods`, `notifications`, `orbits`, `paymentRequests`, `posts`, `presence`, `purchases`, `reports`, `sparkConnections`, `stories`, `swipes`, `users`, `voiceNotes`, `vibeRoomMessages`, `vibeRoomPresence`, and `zoneMembers`. Functions also write Firestore documents.

## Confirmed sensitive fields and access paths

- `datingProfiles/{uid}` includes `email` and `datingPassword` in the same document that the dating discovery screen queries for active profiles. The current rules let any signed-in account read these values. The password appears to be stored as ordinary document text.
- `users/{uid}` contains editable `phone`, `location`, `bio`, `coins` and other profile fields. Social discovery currently lists `users`; chat-start lookup searches users by display name; reporting resolves a username from users. These access patterns expose private user-document fields under the live rule.
- An additive production backfill created 15 `publicProfiles/{uid}` documents from an explicit field mask and allowlist. No private `users` documents were modified by the backfill. The app changes in this branch switch discovery, chat-start lookup, report username resolution, and the shared profile helper to `publicProfiles`.
- The production legacy-field cleanup scanned one `datingProfiles` document, confirmed its password already existed in the owner's `users/{uid}` document, then removed only `email` and `datingPassword` from the Dating profile. A read-only verification found zero remaining Dating profiles with either legacy field.
- The client changes wallet/coin values in user documents and writes reward, purchase, and feature activation records; those writes are not authoritative while client access is unrestricted.

## High-risk access patterns

- `users` contains account/profile data and is queried broadly for discovery and username lookup. Firestore rules cannot hide selected fields inside a readable document. Public profile discovery therefore needs a separate, minimal public-profile document.
- The app queries unscoped user/profile/feed/story collections for discovery, so simply replacing the catch-all with owner-only rules will break existing flows. The queries and profile data model must change first.
- Messages and conversations need participant-based reads and constrained writes. Current blanket rules do not enforce either.
- Reports should be created by the reporter and readable only by an authorized moderation role; blanket rules currently allow other users to read or alter reports.
- Block records are currently self-scoped in some screens, but the current deployed rules do not enforce ownership or apply block relationships to discovery.
- Coin balances, reward claims, purchases, and feature activations are mutated by client screens; these need server-authoritative validation before rules can make balances tamper-resistant.
- Location, dating visibility, and social visibility need separate fields and explicit enforcement; storing a preference alone does not hide data.

## Recommended safe migration order

1. Add a `publicProfiles/{uid}` projection with only approved discovery fields; retain email, phone, birth date, wallet and settings in owner-private documents. Backfill existing profiles before switching discovery reads.
2. Update all profile search, report lookup, messages start-chat and feed/profile reads to use the public projection; keep owner writes synchronized and validate allowed fields.
3. Define per-collection rules for profile ownership, message participants, report moderation, block ownership, public feed visibility, and server-only wallet/payment writes.
4. Add the rules path to `firebase.json`, review the rules against every current query/write, run Rules Simulator or Emulator coverage, then deploy rules only after the app is compatible.
5. Implement real settings controls only when they are connected to the visibility and notification behavior they claim to control.

## Scope and caveats

This inventory is based on static scans of current app screens and one read of the deployed rules, plus the additive public-profile backfill and narrow Dating field cleanup described above. The backfill read only allowlisted profile fields and wrote new public projection documents; the cleanup preserved the owner's password and removed only the two legacy Dating fields. Dynamic collection paths and any access outside the scanned client/functions files still need review before final rules are written.
