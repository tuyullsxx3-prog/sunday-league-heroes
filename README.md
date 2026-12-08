# Sunday League Heroes

[![Best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/tuyullsxx3-prog/sunday-league-heroes/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/tuyullsxx3-prog/sunday-league-heroes/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Sunday League Heroes is a three-a-side soccer game built for the make.fun best soccer game bounty. You play the Mudlarks' number 10 on a muddy council pitch by the harbour, against North Pier Athletic. A match lasts two minutes. If the score is tied at full time, golden goal extra time decides it.

## How it plays

Pass with J or Space, shoot with K, sprint with Shift, switch players with L or Tab, pause with P or Esc. Hold K to charge a shot: it goes harder and rises, but it leaves the shooter standing still for a beat. The mouse works too. Click a teammate to pass to them, click open pitch to shoot there.

Sprinting drains stamina. A tired player runs slower and shoots weaker, so passing and holding shape beats chasing the ball all match. The nearest opponent presses the ball carrier while the others hold their shape. Each keeper shuffles on the line and dives at shots on target.

A goal stops play for a short celebration, the crowd bounces, and the conceding team kicks off from the centre. The match always ends, and the full time screen shows the final score, shots, passes, possession, and the man of the match.

## How to run it

There is no build step. Serve the game folder with any static server and open it in a desktop browser. The included server does it:

```
node serve.ts
```

Then open http://localhost:8080. The game runs offline from its own files. All art is drawn by code and all sound is synthesised, so nothing is loaded from outside.

## How it is put together

The game is Phaser 4.2.1, vendored under game/vendor. The match rules (clock, goals, stamina, passing, AI) live in plain modules under game/src/rules with no Phaser import, and they run under the plain Node test runner. Scenes only read that state and draw it. The four screenshots in screenshots/ come from the staging in game/src/shots.js, one fixed state per shot.
