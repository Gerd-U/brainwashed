# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Students, 12-17 years old (teenagers)**, learning English in class. They play on their own phones as controllers and watch the shared screen. The game must feel like an app they would actually use, never childish.
- **The English teacher (host)** runs the game from a laptop connected to a projector: creates the room, controls the pace (pause, skip, kick, end), awards pronunciation points and leads the follow-up conversation after each poll.

## Product Purpose

Brainwashed! is a real-time, turn-based memory game for English class about social media and its effects ("Social Media Brainwash"). Students match vocabulary/expressions with their meanings, answer polls between rounds and talk about their own habits. Success: the whole class stays engaged, students say the words out loud, and the polls start real conversations in English.

## Positioning

A classroom memory game about the social networks it criticizes: players collect word pairs like stickers while the game speaks the language of apps (likes, notifications, stories, trending), so the medium itself is part of the lesson about getting "brainwashed".

## Operating Context

- Projected in a **lit classroom** (lights on / daylight) onto a projector screen: low contrast and washed-out darks are the real viewing condition. The host page targets 1920x1080 but also runs on laptops and tablets.
- 8 students typical, 10 max, each on their own phone (portrait, sometimes landscape), joining by QR code.
- Sessions are live and noisy; the projector must read from the back of the room.
- Deployed as a static site on Vercel; realtime through Supabase.

## Capabilities and Constraints

- Host is the source of truth; phones never see a card's text before it is flipped nor a poll's answer before the result.
- 5 rounds (3 optional) of 6 pairs, polls between rounds, podium, recap, results CSV, custom decks via CSV, reactions, late join, The Algorithm rule, pronunciation award, wake lock, reconnection.
- Game UI language: English. Documentation: Spanish.

## Brand Commitments

- Name shown on screen: **Brainwashed!** (the user dropped the old "Brainfeed" name). Its social-media vocabulary (posts, likes, notifications, stories, trending, feed) is part of the concept and must stay.
- **The chibi characters stay as they are**: Sloth, Toucan, Red frog, Howler monkey, Cat, Fox, Panda, Penguin, Capybara, Owl, each with its username, color and accessory and 4 states (idle, turn, happy, sad) plus the full-body lifter. **A raccoon must be one of the characters** (added by the user's request).
- No real social network logos or brands.

## Evidence on Hand

- Deck content: `shared/decks/socialMedia.ts` (30 pairs, 4 polls). Custom decks come from teachers' CSV files.
- No testimonials, photos or real student data; do not invent them.

## Product Principles

1. Readable from the back of a lit classroom beats subtle beauty.
2. The feed parody is the lesson: every screen should feel like a social app, with its tricks made visible.
3. Teen-credible, never childish; playful through the characters, not through decoration.
4. The teacher stays in control of the pace at all times.

## Accessibility & Inclusion

- Text on the projector must keep at least 4.5:1 contrast under washed-out projection; never rely on color alone (matched cards also show the finder's face).
- Students join with a nickname (max 15 characters), not their real name.
