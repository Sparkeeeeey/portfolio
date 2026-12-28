# Roundhill

A small browser arena shooter. Everyone who opens the page and presses Play joins the same lobby. Bots join in (four per team, or four in free for all), and anyone can change or switch them off.

Static files only: turn on GitHub Pages for the branch and open the page. Players connect browser to browser through [PeerJS](https://peerjs.com), so players in a match can see each other's IP address.

Uses three.js and PeerJS (both MIT, in `lib/`).

After changing any file, run `python3 stamp.py` here before pushing. It gives the build a new version so players update by themselves.

Recorded sounds live in `sounds/` and are listed in `FILES` at the top of the playback part of `js/sfx.js`. Sidearm shot and reload: [Mixkit](https://mixkit.co) sound effects, Mixkit License. Sniper shot: "one use camera clic" by emmanuel, sound 16461 (file supplied by the site owner; check its license). Club swing and own death: cut from clips supplied by the site owner (source and license unknown). Kill sound: "hehe boi" by jomamacreams, sound 584419 (same note).
