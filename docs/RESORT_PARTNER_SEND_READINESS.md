# Resort Partner Send Readiness

Last updated: 2026-05-30

This is the no-send staging layer for resort and vacation-club outreach. Nothing in this file authorizes sending email, submitting contact forms, calling, or logging a touch as completed.

The purpose is to get Bowman Web Services to the point where Tom can review a real outbound queue, approve or reject each route, and then decide when to send.

## Send Rule

No outreach goes out until all of these are true:

1. Target is in `docs/resort-partner-outreach-approval-queue.csv`.
2. Public route is verified from an official or strongly credible source.
3. First message is written as a routing request, not a hard pitch.
4. Contact is not marked `do not contact` or `covered`.
5. Tom manually approves the target and the exact wording.

## Current Readiness

The first five are already closest to send-ready:

1. Occidental Vacation Club / Barcelo Hotel Group
2. Vida Vacations / Grupo Vidanta
3. Mexico Destination Club / Grupo Xcaret
4. TAFER Residence Club / Villa del Palmar / Garza Blanca
5. Krystal Grand Cancun / Krystal Hotels

The next prepared review queue adds high-fit membership and resort-club routes:

1. TravelSmart VIP
2. Prime Travelers Club by Royalton
3. Lifestyle Holidays Vacation Club
4. Palladium Travel Club
5. Privilege Club / Bahia Principe
6. Iberostar Group / The Club research route
7. Palace Elite
8. Fiesta Americana Vacation Club
9. Oasis The Leisure Club

## Preferred First Message Shape

Subject pattern:

`Routing question for [program] partner traffic`

Short message pattern:

```text
Hi [Name],

I run Bowman Web Services. We build owned search, bilingual content, AI phone, and qualified inquiry paths for resort and vacation club programs.

I am trying to route a business-development question correctly for [program]. Who handles approved partner traffic, qualified inquiry generation, promotional traffic, or membership marketing support?

Short partner brief:
https://bowmanwebservices.com/resort-partner-brief/

Relevant service page:
https://bowmanwebservices.com/services/resort-partner-traffic/

I am not reaching out as a guest or member. I am trying to find the person who owns partner traffic or qualified inquiry relationships.

Tom Bowman
Bowman Web Services LLC
386-384-8445
contact@bowmanwebservices.com
```

## What To Avoid

- Do not say Bowman Web Services is already approved by the resort, club, or hotel group.
- Do not promise guaranteed qualified couples.
- Do not imply official affiliation.
- Do not use member complaint forums as a primary contact source.
- Do not contact Royal Elite / Sandos unless the user explicitly changes that rule.
- Do not hard-pitch price or packages in the first touch.

## Approval Workflow

Use `docs/resort-partner-outreach-approval-queue.csv` as the review queue.

Statuses:

- `drafted` means a route and angle are prepared for review.
- `needs route verification` means the organization is promising but the contact route is not clean enough yet.
- `approved to send` can only be set by the user.
- `sent` can only be set after a real touch is completed.
- `do not contact` means stop unless the user changes direction.

## Next Work

Before actual sending, the next practical work is:

1. Fill exact first-message drafts for each approval-queue row.
2. Add the best two BWS links per target.
3. Verify any contact route that is still general customer service.
4. Let Tom review the entire queue.
5. Only after approval, send in a small batch and log real responses.
