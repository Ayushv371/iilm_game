# IILM Campus Quest

<p align="center">
  <img src="public/iilm-logo.png" alt="IILM University logo" width="112" />
</p>

<p align="center">
  <strong>Explore the campus. Find your next adventure.</strong><br />
  A browser-based, third-person 3D tour of IILM University, Greater Noida.
</p>

<p align="center">
  <a href="https://iilm-game.vercel.app/"><strong>Play Live Demo »</strong></a>
</p>

<p align="center">
  <code>Three.js</code> &nbsp;·&nbsp; <code>Vite</code> &nbsp;·&nbsp; <code>Desktop + Touch</code>
</p>

## Take a look around

Wander a detailed red-brick campus, step inside its buildings, and discover activities at your own pace. The experience runs in your browser and starts in **Free Explore Mode**—there's no fixed route to follow.

### Explore and play

- **Roam the campus** — explore landscaped paths, courtyards, gates, and a live minimap.
- **Visit 10 enterable buildings** — discover custom interiors, from the Central Library and Cafeteria/Mess to classrooms, the Engineering Block, and SVH halls.
- **Find your way** — open the campus map and fast-travel to highlighted locations.
- **Try campus activities** — play chess against the computer, kick a football, and ring temple bells.
- **Choose your character** — select from two male and two female student avatars, then enter your own name.
- **Meet the campus community** — students, staff, and faculty have names; approach nearby characters to talk.
- **Take a ride** — ride the Bullet 650 or drive the THAR.
- **Explore inside** — view the weekly mess menu and use elevators to visit every floor of multi-storey buildings.
- **Choose how to play** — use a keyboard and mouse or switch to mobile/tablet touch controls.
- **Make it yours** — adjust the camera, toggle generated sound, or enter fullscreen from the in-game controls.

## Getting started

You'll need [Node.js](https://nodejs.org/) 18 or later and npm.

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev
```

Open **http://localhost:5173** in a WebGL-capable browser, choose your controls, and select **Enter Campus**.

## Controls

| Action | Desktop / laptop | Mobile / tablet |
| --- | --- | --- |
| Move | `W` `A` `S` `D` or arrow keys | Left joystick |
| Run | Hold `Shift` | Tap **Run** |
| Jump | `Space` | Tap **Jump** |
| Interact / close dialogue | `E` | Tap the on-screen **Use** button |
| Ride Bullet 650 / THAR | `E` near a vehicle; `W` / `S` accelerate or reverse, `A` / `D` steer, `E` exits | Use the joystick; **Use** parks the bike |
| Look around | Drag the screen, or enable mouse lock with `Backspace` | Swipe the screen |
| Open / close campus map | `M` or the **Map** button | Tap **Map** |
| Change floors indoors | `1`–`4` or the floor buttons | Tap a floor button |
| Zoom camera | Mouse wheel | Use the camera view button |

The start screen and **Touch** button let you switch control modes at any time.

## Build and preview

```bash
# Create a production build in dist/
npm run build

# Serve the production build locally
npm run preview
```

The Vite configuration uses a relative asset base, so the generated `dist/` site can be hosted as a static website, including under a subpath.

## Project layout

```text
.
├── index.html              # Game shell, start screen, HUD, and dialogs
├── public/
│   └── iilm-logo.png       # University logo
└── src/
    ├── main.js             # Game setup, controls, interactions, and render loop
    ├── campusData.js       # Campus layout, buildings, map points, and zones
    ├── campusBuilder.js    # Outdoor 3D campus scene
    ├── interiors.js        # Building interiors and floor layouts
    ├── characters.js       # Player and character models
    ├── chessEngine.js      # Legal chess moves and computer opponent
    ├── chessUI.js          # Chess interface
    ├── minimap.js          # Minimap and clickable campus map
    ├── textures.js         # Procedural textures and signs
    ├── audio.js            # Synthesized sound effects
    └── style.css           # Interface styling and responsive controls
```

## Built with

- [Three.js](https://threejs.org/) for the real-time 3D experience
- [Vite](https://vite.dev/) for local development and production builds
- Web Audio API for synthesized game sounds
- [Vercel Web Analytics](https://vercel.com/docs/analytics) for usage analytics
