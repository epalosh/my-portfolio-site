# Coliseum Labs loop

The home page's lead project plays four real Robot Sumo rounds, listed in [`matches.json`](matches.json) in the order
they play. Each has its match page's address, its round (from 0) and when it starts in the loop (seconds). Ethan chose
them on 2027-01-01 from 100 that fit the Robot Sumo home page's own rule: a ring-out in 3 to 5 seconds.

To change the matches, edit `matches.json` (the match id is the end of a match page's address), run `film/make.sh`,
then update the comment beside `img.coliseum` in `site/content/site.ts`.

The films use the standard arena view at real speed with no slow motion. Replays hold 50 positions a second and the
site's player smooths between them, so 120 frames a second looks as it does on a 120 Hz screen.

`film/` runs Coliseum Labs' own arena code, which is private, so it is kept local and not committed. It needs that
checkout at `~/Documents/coliseumlabs`.
